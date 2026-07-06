from rest_framework import serializers
from Entidade.models import Entidade, Role, EntidadeUsuario, DocumentacaoEntidade
from Usuarios.serializer import EnderecoSerializer
from Auxiliares.serializer import AnexoSerializer

class EntidadeSerializer(serializers.ModelSerializer):
    assinatura_secretario = AnexoSerializer()
    logo = AnexoSerializer()
    imagem = AnexoSerializer()
    
    class Meta:
        model = Entidade
        fields = "__all__"

class EntidadeDocSerializer(serializers.ModelSerializer):
    endereco = EnderecoSerializer(read_only=True)
    assinatura_secretario = AnexoSerializer()
    logo = AnexoSerializer()
    imagem = AnexoSerializer()
    
    class Meta:
        model = Entidade
        fields = ['id', 'nome', 'descricao', 'endereco', 'secretaria_nome', 'secreatria_sigla', 'nome_secretario', 'assinatura_secretario', 'logo', 'imagem']

class EntidadeListSerializer(serializers.ModelSerializer):
    cidade_nome = serializers.CharField(source='endereco.cidade.nome', read_only=True, allow_null=True, required=False)
    estado_nome = serializers.CharField(source='endereco.estado.nome', read_only=True, allow_null=True, required=False)

    class Meta:
        model = Entidade
        fields = ['id', 'nome', 'cidade_nome', 'estado_nome','taxas','prazos']

class EntidadeSimpleListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Entidade
        fields = ['id', 'nome', 'cnpj']

class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = "__all__"

class EntidadeUsuarioSerializer(serializers.ModelSerializer):
    entidade = EntidadeSerializer(read_only=True)
    papel = RoleSerializer(read_only=True)

    class Meta:
        model = EntidadeUsuario
        fields = "__all__"

class DocumentacaoEntidadeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentacaoEntidade
        fields = "__all__"