
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('Entidade', '0001_initial'),
        ('Solicitacao', '0001_initial'),
        ('Usuarios', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Logs',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('estagio', models.IntegerField(choices=[(1, 'Solicitacao'), (2, 'Processo'), (3, 'Fiscalizacao'), (4, 'Modulo')])),
                ('descricao', models.TextField()),
                ('acao', models.IntegerField(choices=[(1, 'Solicitacao'), (2, 'Processo'), (3, 'Fiscalizacao'), (4, 'Modulo')])),
                ('procurador', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='procurador', to='Usuarios.usuario')),
                ('requerente', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='requerente', to='Usuarios.usuario')),
                ('solicitacao', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Solicitacao.solicitacao')),
                ('tecnico', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='tecnico', to='Usuarios.usuario')),
            ],
        ),
        migrations.CreateModel(
            name='NotificacoesLogs',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('created_at', models.DateField(auto_now_add=True)),
                ('visto', models.BooleanField(default=False)),
                ('visto_usuario', models.BooleanField(default=False)),
                ('descricao', models.TextField()),
                ('entidade', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade')),
                ('usuario', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Usuarios.usuario')),
            ],
        ),
    ]
