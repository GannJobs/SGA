from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    ChecklistViewSet, CondicionanteViewSet, GeralViewSet
)

fluxo_router = DefaultRouter()
estrutura_router = DefaultRouter()

estrutura_router.register(r'checklists', ChecklistViewSet, basename='checklist')
fluxo_router.register(r'condicionantes', CondicionanteViewSet, basename='condicionante')
fluxo_router.register(r'geral', GeralViewSet, basename='geral')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls)),
    path('estrutura/', include(estrutura_router.urls))
]