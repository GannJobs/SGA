
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('Auxiliares', '0002_initial'),
        ('Entidade', '0001_initial'),
        ('Solicitacao', '0001_initial'),
        ('Usuarios', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Fiscalizacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_inicio', models.DateField()),
                ('data_fim', models.DateField(blank=True, null=True)),
                ('coordenadas', models.JSONField()),
                ('justificativa', models.TextField()),
                ('status', models.CharField(default='Em Andamento', max_length=20)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('client_uuid', models.UUIDField(blank=True, db_index=True, null=True, unique=True)),
                ('condicionante', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.condicionante')),
                ('endereco', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Usuarios.endereco')),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('fiscalizado', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='fiscalizado', to='Usuarios.usuario')),
                ('responsavel', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='fiscalizador', to='Usuarios.usuario')),
                ('solicitacao', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.CreateModel(
            name='ContatoFiscalizacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='CadernoCampo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('anotacao', models.TextField()),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='AutoInterdicaoEmbargo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_interdicao', models.DateTimeField()),
                ('escopo_interdicao', models.TextField()),
                ('prazo_regularizacao', models.DateField()),
                ('medidas_necessarias', models.TextField()),
                ('corrigido', models.BooleanField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='AutoInfracaoCampo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_lavratura', models.DateTimeField()),
                ('artigos_infraccionados', models.TextField()),
                ('descricao_fatos', models.TextField()),
                ('valor_multa_base', models.DecimalField(blank=True, decimal_places=2, max_digits=20, null=True)),
                ('corrigido', models.BooleanField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='FiscalizacaoAnexo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('item', models.CharField(max_length=100)),
                ('anexo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='ParecerJuridico',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_parecer', models.DateField()),
                ('advogado_responsavel', models.TextField()),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('anexo', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
            ],
        ),
        migrations.CreateModel(
            name='TermoAdvertenciaCampo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_emissao', models.DateTimeField()),
                ('fundamentacao_legal', models.TextField()),
                ('prazo_correcao', models.DateField()),
                ('corrigido', models.BooleanField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='TermoApreensao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_apreensao', models.DateTimeField()),
                ('itens_apreendidos', models.JSONField()),
                ('local_guarda', models.TextField()),
                ('condicoes_devolucao', models.TextField(blank=True, null=True)),
                ('realizado', models.BooleanField(default=False)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='TermoNotificacaoCampo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_emissao', models.DateTimeField()),
                ('prazo_correcao', models.DateField()),
                ('descricao_irregularidades', models.TextField()),
                ('artigos_infraccionados', models.TextField(blank=True, null=True)),
                ('corrigido', models.BooleanField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
    ]
