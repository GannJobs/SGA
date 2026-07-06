from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from Licenciamento import urls as licenciamento_urls
from Solicitacao import urls as solicitacao_urls
from Usuarios import urls as usuarios_urls
from Entidade import urls as entidade_urls
from Fiscalizacao import urls as fiscalizacao_urls
from Modulos import urls as modulos_urls
from Auxiliares import urls as auxiliares_urls
from Auxiliares.views import ArquivoView
from Logs import urls as logs_urls
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('', lambda request: HttpResponse("OK")),
    path('sdhfusdi2A413Y45UAuahd45sau/admin/', admin.site.urls),
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('swagger/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/access/', include(usuarios_urls)),
    path('api/', include(licenciamento_urls)),
    path('api/', include(solicitacao_urls)),
    path('api/', include(fiscalizacao_urls)),
    path('api/', include(auxiliares_urls)),
    path('api/', include(modulos_urls)),
    path('api/', include(logs_urls)),
    path('api/', include(entidade_urls)),
    path('api/arquivo/', ArquivoView.as_view()),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)