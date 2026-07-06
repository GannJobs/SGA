
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('Auxiliares', '0002_initial'),
        ('Entidade', '0001_initial'),
        ('Fiscalizacao', '0001_initial'),
        ('Usuarios', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Multa',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('valor', models.DecimalField(decimal_places=2, max_digits=20)),
                ('data_cobranca', models.DateField(blank=True, null=True)),
                ('data_vencimento', models.DateField(blank=True, null=True)),
                ('status', models.CharField(choices=[('PENDENTE', 'Pendente'), ('CONTESTADA', 'Contestada'), ('CANCELADA', 'Cancelada'), ('FINALIZADA', 'Finalizada'), ('VENCIDA', 'Vencida')], default='Pendente', max_length=20)),
                ('fundamentacao_legal', models.TextField()),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('auto_infracao', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.autoinfracaocampo')),
                ('entidade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
                ('tecnico', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='ContestacaoMulta',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('data_contestacao', models.DateField(auto_now_add=True)),
                ('justificativa', models.TextField()),
                ('retorno', models.TextField(blank=True, null=True)),
                ('status', models.CharField(choices=[('PENDENTE', 'Pendente'), ('APROVADA', 'Aprovada'), ('REJEITADA', 'Rejeitada')], default='PENDENTE', max_length=20)),
                ('resposta', models.BooleanField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('documento_justificativa', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='documento_justificativa', to='Auxiliares.anexo')),
                ('documento_retorno', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='documento_retorno', to='Auxiliares.anexo')),
                ('fiscalizacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.fiscalizacao')),
                ('multa', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.multa')),
            ],
        ),
        migrations.CreateModel(
            name='PagamentoMulta',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('valor', models.DecimalField(decimal_places=2, max_digits=10)),
                ('pago', models.BooleanField(default=False)),
                ('data_pagamento', models.DateField(blank=True, null=True)),
                ('boleto', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='boleto_pagamento_multa', to='Auxiliares.anexo')),
                ('multa', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Fiscalizacao.multa')),
                ('nf', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='nf_pagamento_multa', to='Auxiliares.anexo')),
            ],
        ),
    ]
