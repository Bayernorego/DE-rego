# ============================================================
# DE-REGO — MENU APP (models.py)
# ============================================================
# models.py
from django.db import models
from django.core.cache import cache

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    emoji = models.CharField(max_length=10, blank=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=200, db_index=True)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2, db_index=True)
    emoji = models.CharField(max_length=10, blank=True)
    image = models.ImageField(upload_to='menu/', blank=True, null=True)
    is_vegetarian = models.BooleanField(default=False, db_index=True)
    is_spicy = models.BooleanField(default=False)
    is_gluten_free = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False, db_index=True)
    is_available = models.BooleanField(default=True, db_index=True)
    prep_time_minutes = models.PositiveIntegerField(default=20)
    calories = models.PositiveIntegerField(null=True, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.0)
    review_count = models.PositiveIntegerField(default=0)
    order_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_featured', '-order_count', 'name']
        indexes = [
            models.Index(fields=['category', 'is_available']),
            models.Index(fields=['is_featured', 'is_available']),
            models.Index(fields=['-order_count']),
        ]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Invalidate menu cache on update
        cache.delete('menu_all')
        cache.delete(f'menu_cat_{self.category_id}')


# ============================================================
# serializers.py
# ============================================================
"""
from rest_framework import serializers
from .models import Category, MenuItem

class CategorySerializer(serializers.ModelSerializer):
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'emoji', 'item_count']

    def get_item_count(self, obj):
        return obj.items.filter(is_available=True).count()


class MenuItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = MenuItem
        fields = [
            'id', 'name', 'slug', 'description', 'price', 'emoji',
            'category', 'category_name', 'is_vegetarian', 'is_spicy',
            'is_gluten_free', 'is_featured', 'is_available',
            'prep_time_minutes', 'rating', 'review_count', 'order_count',
        ]
"""

# ============================================================
# views.py
# ============================================================
"""
from django.core.cache import cache
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAdminUser
from django_filters.rest_framework import DjangoFilterBackend
from .models import Category, MenuItem
from .serializers import CategorySerializer, MenuItemSerializer

CACHE_TTL = 300  # 5 minutes

class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer

    def list(self, request):
        data = cache.get('categories_list')
        if not data:
            qs = self.get_queryset()
            data = CategorySerializer(qs, many=True).data
            cache.set('categories_list', data, CACHE_TTL)
        return Response(data)


class MenuItemViewSet(viewsets.ModelViewSet):
    queryset = MenuItem.objects.select_related('category').filter(is_available=True)
    serializer_class = MenuItemSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'is_vegetarian', 'is_spicy', 'is_gluten_free', 'is_featured']
    search_fields = ['name', 'description']
    ordering_fields = ['price', 'rating', 'order_count', 'name']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [IsAuthenticatedOrReadOnly()]

    def list(self, request):
        # Cache full menu list
        cache_key = f"menu_{request.query_params.urlencode()}"
        data = cache.get(cache_key)
        if not data:
            response = super().list(request)
            cache.set(cache_key, response.data, CACHE_TTL)
            return response
        return Response(data)

    @action(detail=False, methods=['get'])
    def featured(self, request):
        qs = self.queryset.filter(is_featured=True)[:8]
        return Response(MenuItemSerializer(qs, many=True).data)
"""
