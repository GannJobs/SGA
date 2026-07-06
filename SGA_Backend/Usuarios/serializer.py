from rest_framework import serializers

from Auxiliares.serializer import AnexoSerializer
from .models import Usuario, Contato, Endereco, Cidade, Estado
from django.contrib.auth.models import User

class EstadoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Estado
        fields = '__all__'

class CidadeSerializer(serializers.ModelSerializer):
    estado = EstadoSerializer(read_only=True)
    
    class Meta:
        model = Cidade
        fields = '__all__'

class ContatoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contato
        fields = '__all__'

class EnderecoSerializer(serializers.ModelSerializer):
    estado = EstadoSerializer(read_only=True)
    cidade = CidadeSerializer(read_only=True)
    
    class Meta:
        model = Endereco
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'password']
        extra_kwargs = {'password': {'write_only': True}}

class UsuarioSimpleSerializer(serializers.ModelSerializer):
    usuario_sistema = UserSerializer(allow_null=True)
    assinatura = AnexoSerializer()
    comprovante_inscricao_estadual = AnexoSerializer(read_only=True)
    
    class Meta:
        model = Usuario
        fields = '__all__'

class UsuarioSerializer(serializers.ModelSerializer):
    usuario_sistema = UserSerializer(allow_null=True, required=False)
    contato = ContatoSerializer(required=False)
    endereco = EnderecoSerializer(required=False)
    assinatura = AnexoSerializer()
    comprovante_inscricao_estadual = AnexoSerializer(read_only=True)
    
    class Meta:
        model = Usuario
        fields = '__all__'
        depth = 1

    def create(self, validated_data):
        usuario_sistema_data = validated_data.pop('usuario_sistema')
        contato_data = validated_data.pop('contato')
        endereco_data = validated_data.pop('endereco')
        
        user = User.objects.create_user(
            username=usuario_sistema_data['username'],
            password=usuario_sistema_data['password'],
            first_name=usuario_sistema_data.get('first_name', ''),
            last_name=usuario_sistema_data.get('last_name', ''),
            email=usuario_sistema_data.get('email', '')
        )
        
        contato = Contato.objects.create(**contato_data)
        
        endereco = Endereco.objects.create(**endereco_data)
        
        usuario = Usuario.objects.create(
            usuario_sistema=user,
            contato=contato,
            endereco=endereco,
            **validated_data
        )
        
        return usuario
    
    def update(self, instance, validated_data):
        usuario_sistema_data = validated_data.pop('usuario_sistema', None)
        contato_data = validated_data.pop('contato', None)
        endereco_data = validated_data.pop('endereco', None)

        if usuario_sistema_data:
            if instance.usuario_sistema:
                user = instance.usuario_sistema
                if 'username' in usuario_sistema_data:
                    user.username = usuario_sistema_data['username']
                if 'email' in usuario_sistema_data:
                    user.email = usuario_sistema_data['email']
                if 'first_name' in usuario_sistema_data:
                    user.first_name = usuario_sistema_data['first_name']
                if 'last_name' in usuario_sistema_data:
                    user.last_name = usuario_sistema_data['last_name']
                if 'password' in usuario_sistema_data:
                    user.set_password(usuario_sistema_data['password'])
                user.save()
        
        if contato_data:
            if instance.contato:
                for attr, value in contato_data.items():
                    setattr(instance.contato, attr, value)
                instance.contato.save()
            else:
                instance.contato = Contato.objects.create(**contato_data)
        
        if endereco_data:
            if instance.endereco:
                cidade_id = endereco_data.pop('cidade', None)
                estado_id = endereco_data.pop('estado', None)
                
                if cidade_id:
                    try:
                        cidade_id = int(cidade_id) if isinstance(cidade_id, str) else cidade_id
                        cidade_obj = Cidade.objects.get(pk=cidade_id)
                        instance.endereco.cidade = cidade_obj
                    except (Cidade.DoesNotExist, ValueError):
                        pass
                
                if estado_id:
                    try:
                        estado_id = int(estado_id) if isinstance(estado_id, str) else estado_id
                        estado_obj = Estado.objects.get(pk=estado_id)
                        instance.endereco.estado = estado_obj
                    except (Estado.DoesNotExist, ValueError):
                        pass
                
                for attr, value in endereco_data.items():
                    setattr(instance.endereco, attr, value)
                
                instance.endereco.save()
            else:
                cidade_id = endereco_data.pop('cidade', None)
                estado_id = endereco_data.pop('estado', None)
                
                cidade_obj = None
                estado_obj = None
                
                if cidade_id:
                    try:
                        cidade_id = int(cidade_id) if isinstance(cidade_id, str) else cidade_id
                        cidade_obj = Cidade.objects.get(pk=cidade_id)
                    except (Cidade.DoesNotExist, ValueError):
                        pass
                
                if estado_id:
                    try:
                        estado_id = int(estado_id) if isinstance(estado_id, str) else estado_id
                        estado_obj = Estado.objects.get(pk=estado_id)
                    except (Estado.DoesNotExist, ValueError):
                        pass
                
                endereco_data['cidade'] = cidade_obj
                endereco_data['estado'] = estado_obj
                instance.endereco = Endereco.objects.create(**endereco_data)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        return instance
    
    def to_representation(self, instance):
        data = super().to_representation(instance)

        if isinstance(instance, Usuario) and data.get('usuario_sistema') is None:
            cpf = instance.cpf
            cnpj = instance.cnpj
            identificador = cpf if cpf else cnpj

            data['usuario_sistema'] = {
                'id': None,
                'username': identificador,
                'first_name': instance.nome_fantasia if instance.nome_fantasia else '',
                'last_name': '',
                'email': 'Não Cadastrado'
            }

        return data