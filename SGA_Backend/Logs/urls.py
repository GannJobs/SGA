from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    NotificacoesViewSet
)

fluxo_router = DefaultRouter()

fluxo_router.register(r'notificacoes', NotificacoesViewSet, basename='notificacoes')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls)),
]