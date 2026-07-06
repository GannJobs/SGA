
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('Auxiliares', '0001_initial'),
        ('Entidade', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='atividade',
            name='entidade',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade'),
        ),
        migrations.AddField(
            model_name='checklist',
            name='entidade',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade'),
        ),
        migrations.AddField(
            model_name='condicionante',
            name='entidade',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade'),
        ),
        migrations.AddField(
            model_name='grupo',
            name='Divisao',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='Auxiliares.divisao'),
        ),
        migrations.AddField(
            model_name='atividade',
            name='grupo',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='atividades', to='Auxiliares.grupo'),
        ),
        migrations.AddField(
            model_name='grupocondicionante',
            name='entidade',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, to='Entidade.entidade'),
        ),
        migrations.AddField(
            model_name='condicionante',
            name='grupo',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Auxiliares.grupocondicionante'),
        ),
        migrations.AddField(
            model_name='atividade',
            name='classe',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='atividades', to='Auxiliares.subclasseempreendimento'),
        ),
        migrations.AddField(
            model_name='condicionante',
            name='tipologia',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='Auxiliares.tipologia'),
        ),
        migrations.AddField(
            model_name='tipologiaatividade',
            name='atividade',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='tipologias_atividade', to='Auxiliares.atividade'),
        ),
        migrations.AddField(
            model_name='tipologiaatividade',
            name='tipologia',
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='atividades_tipologia', to='Auxiliares.tipologia'),
        ),
    ]
