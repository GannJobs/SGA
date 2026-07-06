from Usuarios.models import Contato
import bleach
import re
import requests
from Logs.models import NotificacoesLogs
from django.core.mail import send_mail, EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

def enviar_email_notificacao(email, nome, entidade, descricao):
    
    assunto_prefixo = "[NOTIFICAÇÃO] "
    prioridade = "geral"
    assunto = f"{assunto_prefixo} Autalização de Processos - {entidade}"
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background-color: {'#4CAF50'}; 
                      color: white; padding: 15px; border-radius: 5px 5px 0 0; }}
            .content {{ background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; }}
            .footer {{ text-align: center; margin-top: 20px; color: #666; font-size: 12px; }}
            .priority {{ display: inline-block; padding: 3px 8px; border-radius: 3px; 
                       background-color: {'#4CAF50'}; 
                       color: white; font-size: 12px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h2>Notificação do Sistema</h2>
            </div>
            <div class="content">
                <p>Olá <strong>{nome}</strong>,</p>
                <p>Você recebeu uma nova notificação:</p>
                
                <div style="background-color: white; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0;">
                    <p><strong>Entidade:</strong> {entidade}</p>
                    <p><strong>Descrição:</strong> {descricao}</p>
                </div>
                
                <p>Esta é uma mensagem automática, por favor não responda este email.</p>
            </div>
            <div class="footer">
                <p>© {datetime.now().year} SGA. Todos os direitos reservados.</p>
                <p>Se não reconhece esta notificação, por favor ignore este email.</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    text_content = f"""
    Notificação do Sistema
    
    Olá {nome},
    
    Você recebeu uma nova notificação:
    
    Entidade: {entidade}
    Descrição: {descricao}
    
    Esta é uma mensagem automática, por favor não responda este email.
    
    © {datetime.now().year} SGA
    """
    
    try:
        email_msg = EmailMultiAlternatives(
            subject=assunto,
            body=text_content,
            from_email=None,
            to=[email]
        )
        email_msg.attach_alternative(html_content, "text/html")
        email_msg.send()
        
        return True
        
    except Exception as e:
        
        try:
            send_mail(
                subject=assunto,
                message=text_content,
                from_email=None,
                recipient_list=[email],
                fail_silently=True
            )
            return True
        except:
            return False

def notification(lista_usuarios, entidade, descricao, nivel):
    # Sistema
    if nivel >= 1:
        for user in lista_usuarios:
            NotificacoesLogs.objects.create(
                usuario=user,
                entidade=entidade,
                descricao=descricao
            )

    # Email
    if nivel >=2:
        for user in lista_usuarios:
            if user.cadastrado: 
                email = user.usuario_sistema.email
                nome_usuario = user.usuario_sistema.first_name or user.usuario_sistema.username
                
                try:
                    enviar_email_notificacao(
                        email=email,
                        nome=nome_usuario,
                        entidade=entidade,
                        descricao=descricao
                    )
                        
                except Exception as e:
                    pass

    # WhatsApp
    if nivel == 3:
        url = 'https://autowk.intbin.com.br/webhook/mensageriasga'
        for user in lista_usuarios:
            if user.cadastrado:
                contato = Contato.objects.filter(usuario=user).first()
                if contato and contato.celular:
                    data = {
                        'notificacao': descricao,
                        'telefone': contato.celular
                    }

def formatar_texto(text):
    base64_images = []

    def store_base64_images(match):
        full_img_tag = match.group(0)
        base64_images.append(full_img_tag)
        return f'__BASE64_IMAGE_{len(base64_images)-1}__'
    
    base64_pattern = r'<img\s+[^>]*src\s*=\s*["\']data:image/[^;]+;base64,[^"\']+["\'][^>]*>'
    text_with_placeholders = re.sub(
        base64_pattern, 
        store_base64_images, 
        text, 
        flags=re.IGNORECASE
    )

    allowed_tags = [
        'p', 'br', 'strong', 'em', 'u', 's', 'sub', 'sup', 
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'img', 'a', 'blockquote', 'code', 'pre', 'span', 'div',
        'mark', 'del', 'ins',
    ]
    
    allowed_attributes = {
        'a': ['href', 'target', 'rel', 'title'],
        'img': ['src', 'alt', 'width', 'height', 'style', 'class'],
        'table': ['border', 'cellpadding', 'cellspacing', 'class', 'style', 'width'],
        'td': ['colspan', 'rowspan', 'class', 'style', 'width', 'height'],
        'th': ['colspan', 'rowspan', 'class', 'style', 'width', 'height'],
        'span': ['style', 'class'],
        'div': ['style', 'class'],
        'p': ['style', 'class'],
        'mark': ['style', 'class'],
        'font': ['size', 'color', 'face', 'style'],
        'b': ['style'],
        'i': ['style'],
        'u': ['style'],
        'strong': ['style'],
        'em': ['style'],
    }

    clean_text = bleach.clean(
        text_with_placeholders,
        tags=allowed_tags,
        attributes=allowed_attributes,
        strip=True
    )

    for i, base64_img in enumerate(base64_images):
        placeholder = f'__BASE64_IMAGE_{i}__'
        clean_text = clean_text.replace(placeholder, base64_img)

    return clean_text

def return_prazo(lista, tipo, tipoL=None):
    if not lista or not isinstance(lista, list):
        return 0

    TIPO_NOME_MAP = {
        1:  None,
    }

    if tipo == 1:
        for item in lista:
            if item.get('tipoL') == tipoL:
                return item.get('prazo', 0)
        for item in lista:
            if item.get('nome') == "Licenciamento Ambiental" and 'tipoL' not in item:
                return item.get('prazo', 0)
        return 0

    nome_alvo = TIPO_NOME_MAP.get(tipo)
    if not nome_alvo:
        return 0

    for item in lista:
        if item.get('nome') == nome_alvo:
            return item.get('prazo', 0)

    return 0