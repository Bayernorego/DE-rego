# ============================================================
# DE-REGO — ORDERS APP (models.py)
# High-throughput: handles 10,000 orders/rush hour
# ============================================================
from django.db import models
from django.conf import settings

class Order(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('preparing', 'Preparing'),
        ('ready', 'Ready for Pickup/Delivery'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
    ]
    DELIVERY_CHOICES = [
        ('delivery', 'Home Delivery'),
        ('pickup', 'Pick Up'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    order_number = models.CharField(max_length=20, unique=True, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    delivery_type = models.CharField(max_length=20, choices=DELIVERY_CHOICES, default='delivery')
    delivery_address = models.TextField(blank=True)
    special_instructions = models.TextField(blank=True)

    # Pricing
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=1500.00)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total = models.DecimalField(max_digits=12, decimal_places=2)

    # Customer info (stored for guest orders too)
    customer_name = models.CharField(max_length=200)
    customer_email = models.EmailField(db_index=True)
    customer_phone = models.CharField(max_length=20)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    estimated_delivery = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['customer_email', '-created_at']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f"Order #{self.order_number} — {self.customer_name}"

    def get_items_summary(self):
        return ', '.join([f"{i.menu_item.name} x{i.quantity}" for i in self.items.select_related('menu_item').all()])

    @classmethod
    def generate_order_number(cls):
        import uuid
        return f"DR{uuid.uuid4().hex[:8].upper()}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    menu_item = models.ForeignKey('menu.MenuItem', on_delete=models.PROTECT, related_name='order_items')
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)  # Price at time of order
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        indexes = [models.Index(fields=['order', 'menu_item'])]

    def save(self, *args, **kwargs):
        self.subtotal = self.unit_price * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity}x {self.menu_item.name}"


# ============================================================
# views.py (Django REST Framework)
# ============================================================
"""
import uuid
from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from .models import Order, OrderItem
from .serializers import OrderSerializer, OrderCreateSerializer


class OrderCreateThrottle(UserRateThrottle):
    rate = '30/min'  # Max 30 orders/min per user


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    throttle_classes_for_create = [OrderCreateThrottle]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Order.objects.select_related('user').prefetch_related('items__menu_item').all()
        return Order.objects.filter(customer_email=user.email).prefetch_related('items__menu_item')

    @transaction.atomic
    def create(self, request):
        # Use atomic transaction for data integrity
        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Calculate totals
        subtotal = sum(
            item['menu_item'].price * item['quantity']
            for item in data['items']
        )
        delivery_fee = 1500 if data['delivery_type'] == 'delivery' else 0
        total = subtotal + delivery_fee - data.get('discount', 0)

        # Create order
        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            order_number=Order.generate_order_number(),
            delivery_type=data['delivery_type'],
            delivery_address=data.get('delivery_address', ''),
            special_instructions=data.get('special_instructions', ''),
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            total=total,
            customer_name=f"{data['customer_first_name']} {data['customer_last_name']}",
            customer_email=data['customer_email'],
            customer_phone=data['customer_phone'],
            estimated_delivery=timezone.now() + timedelta(minutes=45),
        )

        # Bulk create order items for efficiency
        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                menu_item=item['menu_item'],
                quantity=item['quantity'],
                unit_price=item['menu_item'].price,
                subtotal=item['menu_item'].price * item['quantity'],
            )
            for item in data['items']
        ])

        # Update menu item order counts asynchronously
        from .tasks import update_menu_order_counts, send_order_confirmation
        update_menu_order_counts.delay([i['menu_item'].id for i in data['items']])
        send_order_confirmation.delay(order.id)

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get('status')
        valid = [s[0] for s in Order.STATUS_CHOICES]
        if new_status not in valid:
            return Response({'error': 'Invalid status'}, status=400)
        order.status = new_status
        if new_status == 'confirmed':
            order.confirmed_at = timezone.now()
        elif new_status == 'delivered':
            order.delivered_at = timezone.now()
        order.save(update_fields=['status', 'confirmed_at', 'delivered_at'])
        return Response(OrderSerializer(order).data)
"""
