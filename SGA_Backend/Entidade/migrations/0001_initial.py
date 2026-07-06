
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('Auxiliares', '0001_initial'),
        ('Usuarios', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Role',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('nome', models.CharField(max_length=50)),
                ('descricao', models.TextField(blank=True, null=True)),
            ],
        ),
        migrations.CreateModel(
            name='Entidade',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('nome', models.CharField(max_length=100)),
                ('descricao', models.TextField(blank=True, null=True)),
                ('cnpj', models.CharField(blank=True, max_length=14, null=True)),
                ('legislacao', models.TextField(blank=True, null=True)),
                ('secretaria_nome', models.CharField(blank=True, max_length=100, null=True)),
                ('secreatria_sigla', models.CharField(blank=True, max_length=20, null=True)),
                ('nome_secretario', models.CharField(blank=True, max_length=100, null=True)),
                ('prazos', models.JSONField(blank=True, null=True)),
                ('taxas', models.JSONField(blank=True, null=True)),
                ('nivel', models.CharField(default='C5', max_length=20)),
                ('pagamento_automatico', models.BooleanField(default=False)),
                ('compensacao_ambiental', models.BooleanField(default=False)),
                ('client_id_s3', models.CharField(blank=True, max_length=100, null=True)),
                ('assinatura_secretario', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='assinatura_secretario', to='Auxiliares.anexo')),
                ('endereco', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.endereco')),
                ('imagem', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='imagem_entidade', to='Auxiliares.anexo')),
                ('logo', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='logo_entidade', to='Auxiliares.anexo')),
            ],
        ),
        migrations.CreateModel(
            name='DocumentacaoEntidade',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('tipo', models.IntegerField(choices=[(1, 'Licenciamento Ambiental')])),
                ('documentos', models.JSONField()),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
            ],
        ),
        migrations.CreateModel(
            name='EntidadeUsuario',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('usuario', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
                ('papel', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.role')),
            ],
        ),
    ]
