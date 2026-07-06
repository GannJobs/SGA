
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
            name='LicenciamentoAmbiental',
            fields=[
                ('numero_ato', models.IntegerField(blank=True, null=True)),
                ('tipo', models.IntegerField(choices=[(1, 'Licença Prévia (LP)'), (2, 'Licença de Instalação (LI)'), (3, 'Licença de Operação (LO)'), (4, 'Licença Simplificada (LS)'), (5, 'Licença de Operação Corretiva (LOC)'), (6, 'Licença Ambiental de Recuperação (LAR)'), (7, 'Licença de Instalação e Operação (LIO)'), (8, 'Licença Ambiental Unificada (LAU)'), (9, 'Licença Ambiental de Regularização (LR)'), (10, 'Licença Ambiental de Alteração (LAA)')])),
                ('codigo_interno', models.AutoField(primary_key=True, serialize=False)),
                ('descricao_detalhada', models.TextField(blank=True, null=True)),
                ('vencimento', models.DateField(blank=True, null=True)),
                ('data_prazo', models.DateField(blank=True, null=True)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('updated_at', models.DateField(auto_now=True)),
                ('porte', models.TextField()),
                ('quantidade', models.IntegerField()),
                ('classe', models.CharField(blank=True, max_length=2, null=True)),
                ('status', models.CharField(default='Em Análise', max_length=50)),
                ('assinatura', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='assinatura_licenciamento', to='Auxiliares.anexo')),
                ('assinatura_entidade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='assinatura_entidade_licenciamento', to='Auxiliares.anexo')),
                ('atividade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.atividade')),
                ('avaliador', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='avaliador_licenciamento', to='Usuarios.usuario')),
                ('entidade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('requerente', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='requerente_licenciamento', to='Usuarios.usuario')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='licenciamento', to='Solicitacao.solicitacao')),
            ],
        ),
    ]
