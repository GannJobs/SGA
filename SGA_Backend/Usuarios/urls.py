from .views import AcessModelViewSet
from rest_framework.routers import DefaultRouter

acess_router = DefaultRouter()
acess_router.register(r'usuarios', AcessModelViewSet, basename='usuario')

urlpatterns = acess_router.urls