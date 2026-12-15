from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):

    class Role(models.TextChoices):
        FARMER = 'farmer', 'Farmer'
        EXPERT = 'expert', 'Agricultural Expert'
        SUPPLIER = 'supplier', 'Supplier'

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.FARMER
    )

    phone = models.CharField(
        max_length=20,
        blank=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['phone'],
                condition=~models.Q(phone=''),
                name='unique_non_empty_user_phone'
            )
        ]

    def __str__(self):
        return self.username