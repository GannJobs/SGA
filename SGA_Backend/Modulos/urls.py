from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    VistoriaTecnicaViewSet, ParecerTecnicoViewSet, DecisaoViewSet
)

fluxo_router = DefaultRouter()

fluxo_router.register(r'vistorias', VistoriaTecnicaViewSet, basename='vistoria')
fluxo_router.register(r'pareceres', ParecerTecnicoViewSet, basename='parecer')
fluxo_router.register(r'decisao', DecisaoViewSet, basename='decisao')

urlpatterns = [
    path('fluxo/', include(fluxo_router.urls))
]