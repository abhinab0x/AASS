from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    list_display = (
        'username',
        'email',
        'phone',
        'role',
        'is_active',
        'is_staff',
    )

    list_filter = (
        'role',
        'is_active',
        'is_staff',
        'is_superuser',
    )

    search_fields = (
        'username',
        'email',
        'phone',
    )

    ordering = ('username',)

    fieldsets = UserAdmin.fieldsets + (
        (
            'AgroSense Information',
            {
                'fields': ('role', 'phone'),
            },
        ),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (
            'AgroSense Information',
            {
                'fields': ('email', 'role', 'phone'),
            },
        ),
    )