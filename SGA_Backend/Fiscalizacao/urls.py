from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import FiscalizacaoViewSet, MultaModelViewSet

fluxo_router = DefaultRouter()


fluxo_router.register(r'fiscalizacoes', FiscalizacaoViewSet, basename='fiscalizacao')
fluxo_router.register(r'multas', MultaModelViewSet, basename='multa')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls))
]