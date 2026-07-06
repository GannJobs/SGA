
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
            name='Decisao',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(0, 'Soliticação'), (1, 'Licenciamento Ambiental')])),
                ('id_processo', models.IntegerField()),
                ('aprovado', models.BooleanField()),
                ('data_decisao', models.DateField(auto_now=True)),
                ('justificativa', models.TextField(blank=True, null=True)),
                ('autor', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='ParecerTecnico',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(0, 'Soliticação'), (1, 'Licenciamento Ambiental')])),
                ('id_processo', models.IntegerField()),
                ('fase_empreendimento', models.JSONField(blank=True, default=list)),
                ('observacoes', models.TextField(blank=True, null=True)),
                ('parecer_final', models.TextField(blank=True, null=True)),
                ('data', models.DateField(auto_now=True)),
                ('finalizado', models.BooleanField(default=False)),
                ('assinatura', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Auxiliares.anexo')),
                ('autor', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
                ('entidade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
            ],
        ),
        migrations.CreateModel(
            name='ParecerCoautores',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('autor', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
                ('parecer', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Modulos.parecertecnico')),
            ],
        ),
        migrations.CreateModel(
            name='ParecerAnexo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('anexo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('parecer', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Modulos.parecertecnico')),
            ],
        ),
        migrations.CreateModel(
            name='VistoriaTecnica',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('tipo', models.IntegerField(choices=[(0, 'Soliticação'), (1, 'Licenciamento Ambiental')])),
                ('id_processo', models.IntegerField()),
                ('checklist_preenchido', models.JSONField(null=True)),
                ('observacoes', models.TextField(blank=True, null=True)),
                ('contato_relacionado', models.TextField(blank=True, null=True)),
                ('data_vistoria', models.DateField(blank=True, null=True)),
                ('assinatura', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Auxiliares.anexo')),
                ('autor', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='Usuarios.usuario')),
                ('checklist', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='Auxiliares.checklist')),
            ],
        ),
        migrations.CreateModel(
            name='VistoriaAnexo',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('anexo', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.anexo')),
                ('vistoria', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Modulos.vistoriatecnica')),
            ],
        ),
    ]
