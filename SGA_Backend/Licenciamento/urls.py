from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    LicenciamentoAmbientalViewSet
)

fluxo_router = DefaultRouter()

fluxo_router.register(r'licenciamentos', LicenciamentoAmbientalViewSet, basename='licenciamento')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls)),
]