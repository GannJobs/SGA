from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    SolicitacaoViewSet
)

fluxo_router = DefaultRouter()

fluxo_router.register(r'solicitacao', SolicitacaoViewSet, basename='solicitacao')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls))
]