# ============================================================
# DE-REGO — PAYMENTS APP
# Paystack Payment Gateway Integration
# ============================================================
from django.db import models
from django.conf import settings


class Payment(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]

    order = models.OneToOneField('orders.Order', on_delete=models.CASCADE, related_name='payment')
    reference = models.CharField(max_length=100, unique=True, db_index=True)
    paystack_id = models.CharField(max_length=100, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default='NGN')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    payment_method = models.CharField(max_length=50, blank=True)  # card, bank, ussd etc
    channel = models.CharField(max_length=50, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['status', '-created_at'])]

    def __str__(self):
        return f"Payment {self.reference} — {self.status}"


# ============================================================
# paystack.py — Paystack API client
# ============================================================
"""
import hmac
import hashlib
import requests
from django.conf import settings

PAYSTACK_BASE = 'https://api.paystack.co'

def get_headers():
    return {
        'Authorization': f'Bearer {settings.PAYSTACK_SECRET_KEY}',
        'Content-Type': 'application/json',
    }

def initialize_transaction(email, amount_naira, reference, metadata=None, callback_url=None):
    '''Initialize a Paystack transaction. Amount in Naira (converted to kobo).'''
    payload = {
        'email': email,
        'amount': int(amount_naira * 100),  # Convert to kobo
        'reference': reference,
        'currency': 'NGN',
        'metadata': metadata or {},
        'channels': ['card', 'bank', 'ussd', 'bank_transfer'],
    }
    if callback_url:
        payload['callback_url'] = callback_url

    resp = requests.post(f'{PAYSTACK_BASE}/transaction/initialize', json=payload, headers=get_headers())
    return resp.json()

def verify_transaction(reference):
    '''Verify a Paystack transaction by reference.'''
    resp = requests.get(f'{PAYSTACK_BASE}/transaction/verify/{reference}', headers=get_headers())
    return resp.json()

def verify_webhook_signature(payload_bytes, signature):
    '''Verify Paystack webhook signature to prevent fraud.'''
    expected = hmac.new(
        settings.PAYSTACK_SECRET_KEY.encode('utf-8'),
        payload_bytes,
        hashlib.sha512
    ).hexdigest()
    return hmac.compare_digest(expected, signature)
"""

# ============================================================
# views.py
# ============================================================
"""
import uuid
import json
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from orders.models import Order
from .models import Payment
from .paystack import initialize_transaction, verify_transaction, verify_webhook_signature


@api_view(['POST'])
@permission_classes([AllowAny])
def initiate_payment(request):
    order_id = request.data.get('order_id')
    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return Response({'error': 'Order not found'}, status=404)

    reference = f"DEREGO-{order.order_number}-{uuid.uuid4().hex[:8].upper()}"

    result = initialize_transaction(
        email=order.customer_email,
        amount_naira=float(order.total),
        reference=reference,
        metadata={
            'order_id': str(order.id),
            'order_number': order.order_number,
            'customer_name': order.customer_name,
        }
    )

    if result.get('status'):
        Payment.objects.update_or_create(
            order=order,
            defaults={'reference': reference, 'amount': order.total, 'status': 'pending'}
        )
        return Response({
            'authorization_url': result['data']['authorization_url'],
            'reference': reference,
            'access_code': result['data']['access_code'],
        })

    return Response({'error': 'Failed to initialize payment'}, status=400)


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_payment(request):
    reference = request.data.get('reference')
    if not reference:
        return Response({'error': 'Reference required'}, status=400)

    result = verify_transaction(reference)
    if not result.get('status'):
        return Response({'error': 'Verification failed'}, status=400)

    data = result['data']
    try:
        payment = Payment.objects.get(reference=reference)
        if data['status'] == 'success':
            payment.status = 'success'
            payment.paystack_id = data.get('id', '')
            payment.channel = data.get('channel', '')
            payment.payment_method = data.get('authorization', {}).get('card_type', '')
            payment.paid_at = timezone.now()
            payment.metadata = data
            payment.save()

            # Confirm the order
            payment.order.status = 'confirmed'
            payment.order.confirmed_at = timezone.now()
            payment.order.save(update_fields=['status', 'confirmed_at'])

            return Response({'status': 'success', 'order_number': payment.order.order_number})
        else:
            payment.status = 'failed'
            payment.save()
            return Response({'status': 'failed'})
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)


@method_decorator(csrf_exempt, name='dispatch')
@api_view(['POST'])
@permission_classes([AllowAny])
def paystack_webhook(request):
    '''Handle Paystack webhook events.'''
    signature = request.META.get('HTTP_X_PAYSTACK_SIGNATURE', '')
    payload = request.body

    if not verify_webhook_signature(payload, signature):
        return Response({'error': 'Invalid signature'}, status=400)

    event = json.loads(payload)
    if event.get('event') == 'charge.success':
        reference = event['data']['reference']
        try:
            payment = Payment.objects.get(reference=reference)
            if payment.status != 'success':
                payment.status = 'success'
                payment.paid_at = timezone.now()
                payment.save()
                payment.order.status = 'confirmed'
                payment.order.save(update_fields=['status'])
        except Payment.DoesNotExist:
            pass

    return Response({'status': 'ok'})
"""
