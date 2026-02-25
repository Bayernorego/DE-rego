# ============================================================
# DE-REGO — USERS APP (models.py)
# Custom User model with phone number
# ============================================================
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True, db_index=True)
    phone = models.CharField(max_length=20, blank=True)
    is_admin = models.BooleanField(default=False)
    profile_picture = models.ImageField(upload_to='profiles/', blank=True, null=True)
    date_of_birth = models.DateField(null=True, blank=True)
    newsletter_subscribed = models.BooleanField(default=False)
    promo_code_used = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    class Meta:
        indexes = [models.Index(fields=['email'])]

    def __str__(self):
        return f"{self.get_full_name()} <{self.email}>"

    @property
    def total_orders(self):
        return self.orders.count()

    @property
    def total_spent(self):
        from django.db.models import Sum
        return self.orders.filter(status='delivered').aggregate(Sum('total'))['total__sum'] or 0


# ============================================================
# urls.py
# ============================================================
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('profile/', views.ProfileView.as_view(), name='profile'),
    path('newsletter/subscribe/', views.NewsletterSubscribeView.as_view(), name='newsletter'),
]
"""

# ============================================================
# admin_urls.py (Admin-only endpoints)
# ============================================================
"""
from django.urls import path
from . import admin_views

urlpatterns = [
    path('dashboard/', admin_views.DashboardStatsView.as_view(), name='admin-dashboard'),
    path('orders/', admin_views.AdminOrderListView.as_view(), name='admin-orders'),
    path('orders/<str:pk>/', admin_views.AdminOrderDetailView.as_view(), name='admin-order-detail'),
    path('customers/', admin_views.CustomerListView.as_view(), name='admin-customers'),
]
"""

# ============================================================
# views.py
# ============================================================
"""
from django.contrib.auth import get_user_model
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        email = data.get('email', '').lower().strip()

        if User.objects.filter(email=email).exists():
            return Response({'error': 'An account with this email already exists.'}, status=400)

        user = User.objects.create_user(
            username=email,
            email=email,
            first_name=data.get('first_name', ''),
            last_name=data.get('last_name', ''),
            password=data.get('password'),
            phone=data.get('phone', ''),
        )
        return Response({
            'message': 'Account created successfully!',
            'user': {
                'id': user.id,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'email': user.email,
            }
        }, status=201)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        from django.contrib.auth import authenticate
        email = request.data.get('email', '').lower().strip()
        password = request.data.get('password', '')

        user = authenticate(username=email, password=password)
        if not user:
            return Response({'detail': 'Invalid email or password.'}, status=401)

        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id': user.id,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'email': user.email,
                'is_admin': user.is_admin or user.is_staff,
            }
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            token = RefreshToken(request.data.get('refresh'))
            token.blacklist()
        except TokenError:
            pass
        return Response({'message': 'Logged out successfully'})
"""
