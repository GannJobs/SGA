
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('Auxiliares', '0001_initial'),
        ('Entidade', '0001_initial'),
        ('Usuarios', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='CondicionanteProcesso',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(1, 'Licenciamento Ambiental')])),
                ('codigo', models.IntegerField()),
                ('prazo', models.IntegerField(blank=True, null=True)),
                ('prazo_limite', models.DateField(blank=True, null=True)),
                ('vigente', models.BooleanField(default=False)),
                ('condicionante', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.condicionante')),
            ],
        ),
        migrations.CreateModel(
            name='DilacaoRelatorioCondicionante',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('dias', models.IntegerField()),
                ('aprovado', models.BooleanField(blank=True, null=True)),
                ('retorno_tecnico', models.TextField(blank=True, null=True)),
                ('justificativa', models.TextField()),
                ('relatorio', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.condicionanteprocesso')),
            ],
        ),
        migrations.CreateModel(
            name='PagamentoTaxa',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('valor', models.DecimalField(decimal_places=2, max_digits=10)),
                ('pago', models.BooleanField(default=False)),
                ('data_pagamento', models.DateField(blank=True, null=True)),
                ('boleto', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='boleto_pagamento', to='Auxiliares.anexo')),
                ('nf', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='nf_pagamento', to='Auxiliares.anexo')),
            ],
        ),
        migrations.CreateModel(
            name='CompensacaoAmbiental',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('valor', models.DecimalField(decimal_places=2, max_digits=10)),
                ('descritivo', models.TextField()),
                ('aprovado', models.BooleanField(blank=True, null=True)),
                ('justificativa', models.TextField(blank=True, null=True)),
                ('pagamento', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.pagamentotaxa')),
            ],
        ),
        migrations.CreateModel(
            name='RelatorioCondicionante',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('titulo', models.CharField(max_length=200)),
                ('descricao', models.TextField()),
                ('status', models.IntegerField(choices=[(1, 'Aguardando Avaliação'), (2, 'Relatório Aprovado'), (3, 'Relatório Reprovado')], default=1)),
                ('justificativa', models.TextField(blank=True, null=True)),
                ('vencimento', models.DateField(blank=True, null=True)),
                ('anexo', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('avaliador', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
                ('codigo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.condicionanteprocesso')),
            ],
        ),
        migrations.CreateModel(
            name='Solicitacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(0, 'Soliticação'), (1, 'Licenciamento Ambiental')], default=0)),
                ('renovacao', models.BooleanField(default=False)),
                ('descricao', models.TextField()),
                ('coordenadas', models.JSONField()),
                ('apa', models.BooleanField(default=False)),
                ('status', models.CharField(default='Em Análise', max_length=50)),
                ('taxa_ocupacao', models.DecimalField(blank=True, decimal_places=2, max_digits=8, null=True)),
                ('area_ampliada', models.DecimalField(blank=True, decimal_places=2, max_digits=12, null=True)),
                ('area_total', models.DecimalField(blank=True, decimal_places=2, max_digits=12, null=True)),
                ('area_construida', models.DecimalField(blank=True, decimal_places=2, max_digits=12, null=True)),
                ('area_sistema_tratamento', models.DecimalField(blank=True, decimal_places=2, max_digits=12, null=True)),
                ('numero_lotes', models.IntegerField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('avaliador', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='avaliador', to='Usuarios.usuario')),
                ('endereco', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.endereco')),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('requerente', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='PendenciasSolicitacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('item', models.TextField()),
                ('justificativa', models.TextField(blank=True, null=True)),
                ('data_limite', models.DateField(blank=True, null=True)),
                ('data_criacao', models.DateField(auto_now=True)),
                ('data_entrega', models.DateField(blank=True, null=True)),
                ('retorno', models.TextField(blank=True, null=True)),
                ('status', models.IntegerField(choices=[(1, 'Pendente'), (2, 'Aguardando análise'), (3, 'Finalizado'), (4, 'Indeferiu o processo')], default=1)),
                ('tipo', models.IntegerField(choices=[(0, 'Soliticação'), (1, 'Licenciamento Ambiental')], default=0)),
                ('anexo', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('autor', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
                ('avaliador', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='avaliador_pendencia', to='Usuarios.usuario')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.AddField(
            model_name='pagamentotaxa',
            name='solicitacao',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao'),
        ),
        migrations.CreateModel(
            name='ContatoSolicitacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(0, 'Entidade'), (1, 'Requerente'), (2, 'Procurador'), (3, 'Responsável Técnico'), (4, 'Técnico do Consórcio')], default=0)),
                ('entidade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Entidade.entidade')),
                ('usuario', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='contatos', to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.CreateModel(
            name='AnexosSolicitacao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('item', models.TextField()),
                ('apensado', models.BooleanField(default=False)),
                ('anexo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.CreateModel(
            name='SolicitacaoEnquadramento',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(1, 'Licença Prévia (LP)'), (2, 'Licença de Instalação (LI)'), (3, 'Licença de Operação (LO)'), (4, 'Licença Simplificada (LS)'), (5, 'Licença de Operação Corretiva (LOC)'), (6, 'Licença Ambiental de Recuperação (LAR)'), (7, 'Licença de Instalação e Operação (LIO)'), (8, 'Licença Ambiental Unificada (LAU)'), (9, 'Licença Ambiental de Regularização (LR)'), (10, 'Licença Ambiental de Alteração (LAA)')])),
                ('classe', models.CharField(max_length=2)),
                ('porte', models.TextField()),
                ('quantidade', models.FloatField()),
                ('atividade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.atividade')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.CreateModel(
            name='SolicitacaoMapeamento',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('anexo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
            ],
        ),
        migrations.CreateModel(
            name='SolicitacaoRelacionamentos',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('antiga', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='solicitacao_antiga', to='Solicitacao.solicitacao')),
                ('nova', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='solicitacao_nova', to='Solicitacao.solicitacao')),
            ],
        ),
    ]
