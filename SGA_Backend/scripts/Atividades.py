import os
import django
import re
import json
from django.db import transaction

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SGA.settings')
django.setup()

try:
    from Auxiliares.models import Divisao, Grupo, SubclasseEmpreendimento, Tipologia, Atividade, TipologiaAtividade
except ImportError:
    exit(1)

def parse_porte(porte_raw_text):
    porte_json = []
    if not porte_raw_text:
        return porte_json

    porte_raw_text = porte_raw_text.replace('.', '').replace(',', '.')

    lines = porte_raw_text.strip().split('\n')

    for line in lines:
        line = line.strip()
        if not line:
            continue

        parts = line.split()
        if not parts:
            continue
            
        tamanho = parts[0].capitalize()
        entry = {"tamanho": tamanho}
        
        numbers = re.findall(r'(\d+\.?\d*)', line)
        
        numbers = [float(n) if '.' in n else int(n) for n in numbers]

        if len(numbers) == 1:
            num = numbers[0]
            if '<' in line or '≤' in line:
                entry["max"] = num
            elif '>' in line or '≥' in line:
                entry["min"] = num
        elif len(numbers) == 2:
            entry["min"] = numbers[0]
            entry["max"] = numbers[1]
            
        porte_json.append(entry)
        
    return porte_json


DIVISOES = [
    {"id": "A", "nome": "AGRICULTURA E FLORESTAS"},
    {"id": "B", "nome": "MINERAÇÃO"},
    {"id": "C", "nome": "INDÚSTRIAS"},
    {"id": "D", "nome": "TRANSPORTE"},
    {"id": "E", "nome": "SERVIÇOS"},
    {"id": "F", "nome": "OBRAS CIVIS"},
    {"id": "G", "nome": "EMPREENDIMENTOS URBANÍSTICOS, TURÍSTICOS E DE LAZER"},
]

GRUPOS = [
    {"id": "A2", "nome": "Criação de Animais", "divisao_id": "A"},
    {"id": "A4", "nome": "Supressão de Vegetação", "divisao_id": "A"},
    {"id": "B3", "nome": "Minerais Utilizados na Construção Civil, Ornamentos e Outros", "divisao_id": "B"},
    {"id": "B4", "nome": "Minerais Utilizados na Indústria", "divisao_id": "B"},
    {"id": "C1", "nome": "Produtos Alimentícios e Assemelhados", "divisao_id": "C"},
    {"id": "C2", "nome": "Produtos do Fumo", "divisao_id": "C"},
    {"id": "C3", "nome": "Produtos Têxteis", "divisao_id": "C"},
    {"id": "C4", "nome": "Madeira e Mobiliário", "divisao_id": "C"},
    {"id": "C5", "nome": "Papel e Produtos Semelhantes", "divisao_id": "C"},
    {"id": "C6", "nome": "Fabricação de Produtos Químicos", "divisao_id": "C"},
    {"id": "C7", "nome": "Refino do Petróleo, Produção de Biodiesel e Produtos Relacionados", "divisao_id": "C"},
    {"id": "C8", "nome": "Materiais de Borracha, de Plástico ou Sintéticos", "divisao_id": "C"},
    {"id": "C9", "nome": "Couro e Produtos de Couro", "divisao_id": "C"},
    {"id": "C10", "nome": "Vidro, Pedra, Argila, Gesso, Mármore e Concreto", "divisao_id": "C"},
    {"id": "C11", "nome": "Metalurgia de Metais Ferrosos e Não-Ferrosos e Fabricação e Acabamento de Produtos Metálicos", "divisao_id": "C"},
    {"id": "C12", "nome": "Fabricação de Produtos Metálicos, Exceto Máquinas e Equipamentos", "divisao_id": "C"},
    {"id": "C13", "nome": "Máquinas e Equipamentos Industriais e Comerciais", "divisao_id": "C"},
    {"id": "C14", "nome": "Equipamentos e Componentes Elétricos e Eletrônicos", "divisao_id": "C"},
    {"id": "C15", "nome": "Equipamentos e Materiais de Comunicação", "divisao_id": "C"},
    {"id": "C16", "nome": "Equipamentos de Transporte", "divisao_id": "C"},
    {"id": "D1", "nome": "Bases Operacionais", "divisao_id": "D"},
    {"id": "D2", "nome": "Transporte Aéreo", "divisao_id": "D"},
    {"id": "E1", "nome": "Produção, Compressão, Estocagem e Distribuição de Gás Natural e GLP", "divisao_id": "E"},
    {"id": "E2", "nome": "Geração, Transmissão e Distribuição de Energia", "divisao_id": "E"},
    {"id": "E3", "nome": "Estocagem e Distribuição de Produtos", "divisao_id": "E"},
    {"id": "E4", "nome": "Serviços de Abastecimento de Água", "divisao_id": "E"},
    {"id": "E5", "nome": "Serviços de esgotamento sanitário coleta, transporte, tratamento e disposição de esgotos domésticos", "divisao_id": "E"},
    {"id": "E6", "nome": "Serviços de gerenciamento integrado de resíduos sólidos", "divisao_id": "E"},
    {"id": "E9", "nome": "Telefonia Celular", "divisao_id": "E"},
    {"id": "E10", "nome": "Serviços Funerários", "divisao_id": "E"},
    {"id": "E11", "nome": "Outros Serviços", "divisao_id": "E"},
    {"id": "F1", "nome": "Infraestrutura de Transporte", "divisao_id": "F"},
    {"id": "F2", "nome": "Barragens e Diques", "divisao_id": "F"},
    {"id": "F3", "nome": "Canais", "divisao_id": "F"},
    {"id": "F4", "nome": "Retificação de Cursos D'Água", "divisao_id": "F"},
    {"id": "G1", "nome": "Artes, Cultura, Esporte e Recreação", "divisao_id": "G"},
    {"id": "G2", "nome": "Empreendimentos Urbanísticos", "divisao_id": "G"},
]

SUBCLASSES = [
    {"id": "A2.2", "nome": "Criações Confinadas"},
    {"id": "A2.3", "nome": "Aquicultura"},
    {"id": "A2.4", "nome": "Carcinicultura"},
    {"id": "A2.5", "nome": "Ranicultura"},
    {"id": "A2.6", "nome": "Algicultura"},
    {"id": "A2.7", "nome": "Malacocultura"},
    {"id": "C1.1", "nome": "Carne e Derivados"},
    {"id": "C1.3", "nome": "Laticínios"},
    {"id": "C1.4", "nome": "Conservas, Enlatados e Congelados de Frutas e Vegetais"},
    {"id": "C1.5", "nome": "Cereais"},
    {"id": "C1.7", "nome": "Óleos e Gorduras Vegetais"},
    {"id": "C1.8", "nome": "Produção e Envase de Bebidas"},
    {"id": "C1.9", "nome": "Alimentos diversos"},
    {"id": "C3.2", "nome": "Fabricação de artigos têxteis"},
    {"id": "C4.2", "nome": "Fabricação de Artefatos de Madeira"},
    {"id": "C6.6", "nome": "Produtos de Limpeza, Polimento e Para Uso Sanitário"},
    {"id": "C6.7", "nome": "Perfumes, Cosméticos e Preparados Para Higiene Pessoal"},
    {"id": "C8.2", "nome": "Fabricação e Recondicionamento de Pneus e Câmaras de Ar"},
    {"id": "C10.3", "nome": "Fabricação de Artefatos de Cimento, Fibroamianto, Fibra de vidro, Pó de Mármore e concreto"},
    {"id": "C10.4", "nome": "Fabricação de Artefatos de Barro e Cerâmica, Refratários, Pisos e Azulejos ou Semelhantes"},
    {"id": "C16.3", "nome": "Fabricação de Veículos e Equipamentos de Transporte Rodoviário"},
    {"id": "C16.3.2", "nome": "Fabricação de Triciclos e Motocicletas"},
    {"id": "C16.4", "nome": "Fabricação de Equipamentos de Transporte Aeroviário"},
]

ATIVIDADES_DATA = [
    {
        "id": "A2.2.1",
        "classe_id": "A2.2",
        "grupo_id": "A2",
        "tipologias": ["Bovinos", "Muares", "Equinos"],
        "unidade": "Capacidade Instalada (Número de Animais)",
        "porte_raw": "Pequeno ≥ 50 < 500\nMédio ≥ 500 < 2.000\nGrande ≥ 2.000",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "A2.2.2",
        "classe_id": "A2.2",
        "grupo_id": "A2",
        "tipologias": ["Aves", "Pequenos Mamíferos"],
        "unidade": "Capacidade Instalada (Número de Animais)",
        "porte_raw": "Pequeno > 12.000 < 60.000\nMédio > 60.000 < 400.000\nGrande > 400.000",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "A2.2.3",
        "classe_id": "A2.2",
        "grupo_id": "A2",
        "tipologias": ["Caprinos", "Ovinos"],
        "unidade": "Capacidade Instalada (Número de Animais)",
        "porte_raw": "Pequeno ≥ 500 < 1.000\nMédio > 1.000 < 5.000\nGrande > 5.000",
        "ppg": "M",
        "nivel": "C3"
    },
    {
        "id": "A2.2.4",
        "classe_id": "A2.2",
        "grupo_id": "A2",
        "tipologias": ["Suínos"],
        "unidade": "Capacidade Instalada (Número de Animais)",
        "porte_raw": "Pequeno > 300 < 1.000\nMédio ≥ 1.000 < 5.000\nGrande ≥ 5.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "A2.2.5",
        "classe_id": "A2.2",
        "grupo_id": "A2",
        "tipologias": ["Creche de Suinos"],
        "unidade": "Capacidade Instalada (Número de Animais)",
        "porte_raw": "Pequeno > 1.000 < 8.000\nMédio ≥ 8.000 < 30.000\nGrande ≥ 30.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "A2.3.1",
        "classe_id": "A2.3",
        "grupo_id": "A2",
        "tipologias": ["Piscicultura em Viveiros Escavados"],
        "unidade": "Área (ha)",
        "porte_raw": "Pequeno > 1 < 10\nMédio ≥ 10 < 50\nGrande ≥ 50",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "A2.3.2",
        "classe_id": "A2.3",
        "grupo_id": "A2",
        "tipologias": ["Piscicultura Continental em Tanques-Rede"," Raceway ou Similar"],
        "unidade": "Volume (m³)",
        "porte_raw": "Pequeno < 1.000\nMédio > 1.000 < 5.000\nGrande > 5.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "A2.3.3",
        "classe_id": "A2.3",
        "grupo_id": "A2",
        "tipologias": ["Piscicultura Marinha em Tanques-Rede", "Raceway ou Similar"],
        "unidade": "Volume (m³)",
        "porte_raw": "Pequeno < 5.000\nMédio > 5.000 < 10.000\nGrande ≥ 10.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "A2.4.2",
        "classe_id": "A2.4",
        "grupo_id": "A2",
        "tipologias": ["Carcinicultura em Viveiros Escavados"],
        "unidade": "Área (ha)",
        "porte_raw": "Pequeno < 10\nMédio ≥ 10 < 50\nGrande > 50",
        "ppg": "M",
        "nivel": "C2"
    },
    {
        "id": "A2.5",
        "classe_id": "A2.5",
        "grupo_id": "A2",
        "tipologias": ["Ranicultura"],
        "unidade": "Área (ha)",
        "porte_raw": "Pequeno < 0,04\nMédio ≥ 0,04 < 0,12\nGrande ≥ 0,12",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "A2.6",
        "classe_id": "A2.6",
        "grupo_id": "A2",
        "tipologias": ["Algicultura"],
        "unidade": "Área (ha)",
        "porte_raw": "Pequeno > 1 < 10\nMédio ≥ 10 < 40\nGrande ≥ 40",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "A2.7",
        "classe_id": "A2.7",
        "grupo_id": "A2",
        "tipologias": ["Malacocultura"],
        "unidade": "Área (ha)",
        "porte_raw": "Pequeno > 1 < 5\nMédio ≥ 5 < 30\nGrande ≥ 30",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "A4.1",
        "classe_id": None,
        "grupo_id": "A4",
        "tipologias": ["Supressão de Vegetação no Bioma Mata Atlântica"],
        "unidade": "Área suprimida (ha)",
        "porte_raw": "Pequeno < 100\nMédio > 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "A4.2",
        "classe_id": None,
        "grupo_id": "A4",
        "tipologias": ["Supressão de Vegetação no Bioma Caatinga"],
        "unidade": "Área suprimida (ha)",
        "porte_raw": "Pequeno < 3.000\nMédio > 3.000 < 10.000\nGrande > 10.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "A4.3",
        "classe_id": None,
        "grupo_id": "A4",
        "tipologias": ["Supressão de Vegetação no Bioma Cerrado"],
        "unidade": "Área suprimida (ha)",
        "porte_raw": "Pequeno < 3.000\nMédio > 3.000 < 10.000\nGrande > 10.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "B3.1",
        "classe_id": None,
        "grupo_id": "B3",
        "tipologias": ["Areias", "Arenoso", "Cascalhos", "Filitos"," Saibro"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 150.000\nMédio > 150.000 < 500.000\nGrande ≥ 500.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "B3.2",
        "classe_id": None,
        "grupo_id": "B3",
        "tipologias": ["Areias em Recursos Hídricos"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 75.000\nMédio > 75.000 < 150.000\nGrande ≥ 150.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "B3.3",
        "classe_id": None,
        "grupo_id": "B3",
        "tipologias": ["Caulim"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio ≥ 100.000 < 500.000\nGrande > 500.000",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "B3.4",
        "classe_id": None,
        "grupo_id": "B3",
        "tipologias": ["Basalto", "Calcários", "Gnaisses", "Granitos", "Granulitos", "Metarenitos", "Quartzitos", "Sienitos", "Dentre Outras Utilizadas Para a Produção de Agregados"," Beneficiamento Associado (Britamento)"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio ≥ 100.000 < 500.000\nGrande > 500.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "B3.5",
        "classe_id": None,
        "grupo_id": "B3",
        "tipologias": ["Ardósia", "Dioritos", "Granitos", "Mármores", "Quartzos", "Sienitos", "Dentre Outras Utilizadas Para Revestimento"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 50.000\nMédio ≥ 50.000 < 150.000\nGrande > 150.000",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "B4.1",
        "classe_id": None,
        "grupo_id": "B4",
        "tipologias": ["Argilas", "Caulinita", "Diatomita", "Ilita", "Caulim Dentre Outros"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 60.000\nMédio ≥ 60.000 < 150.000\nGrande > 150.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "B4.2",
        "classe_id": None,
        "grupo_id": "B4",
        "tipologias": ["Cianita", "Feldspato", "Leucita", "Moscovita", "Nefelina", "Quartzo e Turmalina", "Dentre Outros", "Para Manufatura de Vidro/Vitrificação", "Esmaltação e Indústria óptica", "Eletrônica"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 20.000\nMédio > 20.000 < 200.000\nGrande ≥ 200.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "B4.3",
        "classe_id": None,
        "grupo_id": "B4",
        "tipologias": ["Apatita", "Calcário Dolomitico Calcita", "Carnalita", "Dolomita Fosfatos", "Minerais de Borato", "Potássio", "Salgema", "Salitre", "Silvita e Sódio", "Dentre Outros", "Para Produção de Fertilizantes e Corretivos Agrícolas"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio > 100.000 < 500.000\nGrande > 500.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "B4.4",
        "classe_id": None,
        "grupo_id": "B4",
        "tipologias": ["Andalusita", "Anfibólios", "Caulinita", "Coríndon", "Feldspato", "Grafita", "Moscovita", "Pegmatito", "Quartzito Serpentinito", "Silex", "Vermiculita", "Wollastonita", "Xisto e Zirconita", "Dentre Outros", "Para Uso Industrial Não Especificado Anteriormente"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio ≥ 100.000 < 500.000\nGrande > 500.000",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "B4.5",
        "classe_id": None,
        "grupo_id": "B4",
        "tipologias": ["Anidrita", "Barita", "Bentonita", "Calcário Conchifero", "Calcário Calcitico", "Calcita", "Diatomita", "Gipsita", "Magnesita","Talco"],
        "unidade": "Produção Bruta de Minério (t/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio ≥ 100.000 < 500.000\nGrande > 500.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C1.1.1",
        "classe_id": "C1.1",
        "grupo_id": "C1",
        "tipologias": ["Frigorífico e/ou Abate de Bovinos", "Equinos", "Muares."],
        "unidade": "Capacidade Instalada (Cabeças/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C1.1.2",
        "classe_id": "C1.1",
        "grupo_id": "C1",
        "tipologias": ["Frigorífico e/ou Abate de Caprinos","Suínos."],
        "unidade": "Capacidade Instalada (Cabeças/Dia)",
        "porte_raw": "Pequeno > 50 < 300\nMédio ≥ 300 < 1.000\nGrande > 1.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C1.2",
        "classe_id": None,
        "grupo_id": "C1",
        "tipologias": ["Abate de Aves"],
        "unidade": "Capacidade Instalada (Cabeças/Dia)",
        "porte_raw": "Pequeno > 1.000 < 10.000\nMédio ≥ 10.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C1.3",
        "classe_id": None,
        "grupo_id": "C1",
        "tipologias": ["Beneficiamento de Carnes"],
        "unidade": "Capacidade Instalada (t de produto/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 50\nMédio ≥ 50 < 200\nGrande > 200",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.3.1",
        "classe_id": "C1.3",
        "grupo_id": "C1",
        "tipologias": ["Pasteurização e Derivados do Leite"],
        "unidade": "Capacidade Instalada (l de Leite/Dia)",
        "porte_raw": "Pequeno > 2.000 < 25.000\nMédio > 25.000 < 250.000\nGrande > 250.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.4.1",
        "classe_id": "C1.4",
        "grupo_id": "C1",
        "tipologias": ["Industrialização de Frutas, Verduras e Legumes (Compotas, Geléias, Polpas, Doces, etc)"],
        "unidade": "Capacidade Instalada (t de Matéria Prima/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 50\nMédio > 50 < 100\nGrande ≥ 100",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.5.1",
        "classe_id": "C1.5",
        "grupo_id": "C1",
        "tipologias": ["Fabricação de Farinhas, Amidos, Féculas de Cereais, Macarrão, Biscoitos e Assemelhados"],
        "unidade": "Capacidade Instalada (t de Produto/Dia)",
        "porte_raw": "Pequeno > 5 < 100\nMédio ≥ 100 < 300\nGrande ≥ 300",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.5.2",
        "classe_id": "C1.5",
        "grupo_id": "C1",
        "tipologias": ["Industrialização da Mandioca"],
        "unidade": "Capacidade Instalada (t de Produto/Dia)",
        "porte_raw": "Pequeno > 5 < 50\nMédio ≥ 50 < 500\nGrande > 500",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C1.7.1",
        "classe_id": "C1.7",
        "grupo_id": "C1",
        "tipologias": ["Fabricação de Óleos","Fabricação de Margarina"," Fabricação de Outras Gorduras Vegetais"],
        "unidade": "Capacidade Instalada (t de Matéria Prima/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 250\nMédio ≥ 250 < 5.000\nGrande ≥ 5.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C1.8.1",
        "classe_id": "C1.8",
        "grupo_id": "C1",
        "tipologias": ["Destiladas (Aguardente, Whisky e Outros)"],
        "unidade": "Capacidade Instalada (l/Dia)",
        "porte_raw": "Pequeno > 500 < 5.000\nMédio ≥ 5.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C1.8.2",
        "classe_id": "C1.8",
        "grupo_id": "C1",
        "tipologias": ["Fermentadas (Vinhos, Cervejas e Outros)"],
        "unidade": "Capacidade Instalada (l/Dia)",
        "porte_raw": "Pequeno > 1.000 < 25.000\nMédio ≥ 25.000 < 500.000\nGrande > 500.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C1.8.3",
        "classe_id": "C1.8",
        "grupo_id": "C1",
        "tipologias": ["Não Alcoólicas (Refrigerantes, Chá, Sucos e Assemelhados)"],
        "unidade": "Capacidade Instalada (l/Dia)",
        "porte_raw": "Pequeno > 10.000 < 100.000\nMédio > 100.000 < 500.000\nGrande ≥ 500.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.8.4",
        "classe_id": "C1.8",
        "grupo_id": "C1",
        "tipologias": ["Água Mineral"],
        "unidade": "Capacidade Instalada (l/Dia)",
        "porte_raw": "Pequeno ≥ 10.000 < 100.000\nMédio > 100.000 < 500.000\nGrande > 500.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C1.9.1",
        "classe_id": "C1.9",
        "grupo_id": "C1",
        "tipologias": ["Fabricação de Ração Animal"],
        "unidade": "Capacidade Instalada (t de Produto/Dia)",
        "porte_raw": "Pequeno ≥ 50 < 500\nMédio ≥ 500 < 5.000\nGrande ≥ 5.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C2.1",
        "classe_id": None,
        "grupo_id": "C2",
        "tipologias": ["Processamento e Fabricação de Cigarros, Cigarrilhas, Charutos e Assemelhados"],
        "unidade": "Capacidade Instalada (t/Ano)",
        "porte_raw": "Pequeno > 5.000 < 50.000\nMédio > 50.000 < 200.000\nGrande > 200.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C3.1",
        "classe_id": None,
        "grupo_id": "C3",
        "tipologias": ["Beneficiamento, Fiação ou Tecelagem de Fibras Têxteis"],
        "unidade": "Capacidade Instalada (t de Produto/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 1.000\nGrande ≥ 1.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C3.2.1",
        "classe_id": "C3.2",
        "grupo_id": "C3",
        "tipologias": ["Fabricação de Artigos Têxteis com Lavagem e/ou Pintura"],
        "unidade": "Capacidade Instalada (nº de Unidades Processadas/Dia)",
        "porte_raw": "Pequeno > 1.000 < 10.000\nMédio ≥ 10.000 < 100.000\nGrande > 100.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C3.3",
        "classe_id": None,
        "grupo_id": "C3",
        "tipologias": ["Fabricação de Absorventes e Fraldas Descartáveis"],
        "unidade": "Capacidade Instalada (nº de Unidades Processadas/Dia)",
        "porte_raw": "Pequeno > 5.000 < 20.000\nMédio ≥ 20.000 < 300.000\nGrande > 300.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C4.1",
        "classe_id": None,
        "grupo_id": "C4",
        "tipologias": ["Desdobramento (Pranchas, Dormentes e Pranchões)", "Fabricação de Madeira Compensada, Folheada e Laminada"],
        "unidade": "Capacidade Instalada (m³/Ano)",
        "porte_raw": "Pequeno ≥ 1.000 < 10.000\nMédio ≥ 10.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C4.2.1",
        "classe_id": "C4.2",
        "grupo_id": "C4",
        "tipologias": ["Fabricação de Artefatos de Madeira com Tratamento (Pintura, Verniz, Cola e Assemelhados)"],
        "unidade": "Capacidade Instalada (m³/Ano)",
        "porte_raw": "Pequeno ≥ 500 < 10.000\nMédio ≥ 10.000 < 50.000\nGrande > 50.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C5.2",
        "classe_id": None,
        "grupo_id": "C5",
        "tipologias": ["Fabricação de Papel"],
        "unidade": "Capacidade Instalada (t/Ano)",
        "porte_raw": "Pequeno < 10.000\nMédio ≥ 10.000 < 50.000\nGrande > 50.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C5.3",
        "classe_id": None,
        "grupo_id": "C5",
        "tipologias": ["Fabricação de Produtos de Papel Ondulado, Cartolina, Papelão, Papel Cartão ou Semelhantes, Papel Higiênico, Produtos Para Uso Doméstico, Bem Como Embalagens."],
        "unidade": "Capacidade Instalada (t/Ano)",
        "porte_raw": "Pequeno > 200 < 15.000\nMédio ≥ 15.000 < 70.000\nGrande ≥ 70.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C6.6.1",
        "classe_id": "C6.6",
        "grupo_id": "C6",
        "tipologias": ["Fabricação e Mistura de Produtos de Limpeza, Polimento e Para Uso Sanitário."],
        "unidade": "Capacidade Instalada (t/Mês)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 1.000\nGrande > 1.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C6.7.1",
        "classe_id": "C6.7",
        "grupo_id": "C6",
        "tipologias": ["Fabricação e Mistura de Perfumes, Cosméticos e Preparados Para Higiene Pessoal"],
        "unidade": "Capacidade Instalada (t/Mês)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 1.000\nGrande ≥ 1.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C6.9",
        "classe_id": None,
        "grupo_id": "C6",
        "tipologias": ["Velas"],
        "unidade": "Capacidade Instalada (t/Mês)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 500\nGrande ≥ 500",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C7.2",
        "classe_id": None,
        "grupo_id": "C7",
        "tipologias": ["Usina de Asfalto e Emulsão Asfáltica"],
        "unidade": "Capacidade Instalada (t/Mês)",
        "porte_raw": "Pequeno < 10.000\nMédio > 10.000 < 100.000\nGrande > 100.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C7.3",
        "classe_id": None,
        "grupo_id": "C7",
        "tipologias": ["Óleos e Graxas Lubrificantes"],
        "unidade": "Capacidade Instalada de Processamento (m³/Mês)",
        "porte_raw": "Pequeno < 5.000\nMédio ≥ 5.000 < 20.000\nGrande > 20.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C7.4",
        "classe_id": None,
        "grupo_id": "C7",
        "tipologias": ["Biocombustível"],
        "unidade": "Capacidade Instalada (m³/Ano)",
        "porte_raw": "Pequeno < 50.000\nMédio ≥ 50.000 < 500.000\nGrande > 500.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C8.1",
        "classe_id": None,
        "grupo_id": "C8",
        "tipologias": ["Beneficiamento de Borracha Natural"],
        "unidade": "Capacidade Instalada (t/Ano)",
        "porte_raw": "Pequeno < 5.000\nMédio > 5.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C8.2.1",
        "classe_id": "C8.2",
        "grupo_id": "C8",
        "tipologias": ["Fabricação de Pneus e Câmaras de Ar"],
        "unidade": "Capacidade Instalada (un/Mês)",
        "porte_raw": "Pequeno < 10.000\nMédio ≥ 10.000 < 280.000\nGrande > 280.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C8.2.2",
        "classe_id": "C8.2",
        "grupo_id": "C8",
        "tipologias": ["Recondicionamento de Pneus"],
        "unidade": "Capacidade Instalada (Unidade/Mês)",
        "porte_raw": "Pequeno < 10.000\nMédio > 10.000 < 280.000\nGrande > 280.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C8.3",
        "classe_id": None,
        "grupo_id": "C8",
        "tipologias": ["Fabricação de Artefatos de Borracha ou Plástico (Baldes, PET, Elástico e Assemelhados)"],
        "unidade": "Capacidade Instalada (t/Ano)",
        "porte_raw": "Pequeno < 5.000\nMédio ≥ 5.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C8.4",
        "classe_id": None,
        "grupo_id": "C8",
        "tipologias": ["Fabricação de Calçados, Bolsas, Acessórios e Semelhantes"],
        "unidade": "Número de Unidades Produzidas (un/Dia)",
        "porte_raw": "Pequeno ≥ 500 < 5.000\nMédio ≥ 5.000 < 20.000\nGrande ≥ 20.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C8.5",
        "classe_id": None,
        "grupo_id": "C8",
        "tipologias": ["Fabricação de Equipamentos e Acessórios para Segurança e Proteção Pessoal e Profissional"],
        "unidade": "Número de Unidades Produzidas (un/dia)",
        "porte_raw": "Pequeno ≥ 500 < 5.000\nMédio ≥ 5.000 < 20.000\nGrande ≥ 20.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C9.2",
        "classe_id": None,
        "grupo_id": "C9",
        "tipologias": ["Beneficiamento de Couros e Peles Sem Uso de Produto Químico (Salgadeira)"],
        "unidade": "Número de Unidades Processadas (un/Dia)",
        "porte_raw": "Pequeno < 500\nMédio > 500 < 2000\nGrande > 2.000",
        "ppg": "M",
        "nivel": "C2"
    },
    {
        "id": "C9.3",
        "classe_id": None,
        "grupo_id": "C9",
        "tipologias": ["Fabricação de Artigos de Couro"],
        "unidade": "Número de Unidades Produzidas (un/Dia)",
        "porte_raw": "Pequeno ≥ 500 < 5.000\nMédio > 5.000 < 20.000\nGrande > 20.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C10.1",
        "classe_id": None,
        "grupo_id": "C10",
        "tipologias": ["Fabricação do Vidro"],
        "unidade": "Capacidade Instalada (t/Dia)",
        "porte_raw": "Pequeno ≥ 50 < 200\nMédio ≥ 200 < 1.000\nGrande ≥ 1.000",
        "ppg": "M",
        "nivel": "C2"
    },
    {
        "id": "C10.3.1",
        "classe_id": "C10.3",
        "grupo_id": "C10",
        "tipologias": ["Fabricação de Artefatos de Cimento, Pó de Mármore e Concreto"],
        "unidade": "Capacidade Instalada (t de Matéria Prima/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 400\nGrande > 400",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C10.4.1",
        "classe_id": "C10.4",
        "grupo_id": "C10",
        "tipologias": ["Fabricação de Artefatos de Barro e Cerâmica"],
        "unidade": "Capacidade Instalada (t de Argila/Dia)",
        "porte_raw": "Pequeno ≥ 1 < 100\nMédio ≥ 100 < 500\nGrande ≥ 500",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C10.4.2",
        "classe_id": "C10.4",
        "grupo_id": "C10",
        "tipologias": ["Fabricação de Refratários, Pisos e Azulejos ou Semelhantes"],
        "unidade": "Capacidade Instalada (m²/Mês)",
        "porte_raw": "Pequeno < 250.000\nMédio > 250.000 < 1.000.000\nGrande ≥ 1.000.000",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "C10.5",
        "classe_id": None,
        "grupo_id": "C10",
        "tipologias": ["Fabricação de Gesso, Produtos e Artefatos"],
        "unidade": "Capacidade Instalada (t de Matéria Prima/Dia)",
        "porte_raw": "Pequeno ≥ 5 < 100\nMédio > 100 < 500\nGrande > 500",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C10.6",
        "classe_id": None,
        "grupo_id": "C10",
        "tipologias": ["Aparelhamento de Mármore, Ardósia, Granito e Outras"],
        "unidade": "Capacidade Instalada (t de Matéria Prima/Dia)",
        "porte_raw": "Pequeno > 5 < 30\nMédio ≥ 30 < 200\nGrande ≥ 200",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C10.7",
        "classe_id": None,
        "grupo_id": "C10",
        "tipologias": ["Produção de Argamassa"],
        "unidade": "Volume de Produção (t/Dia)",
        "porte_raw": "Pequeno ≥ 10 < 200\nMédio ≥ 200 < 600\nGrande > 600",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C10.8",
        "classe_id": None,
        "grupo_id": "C10",
        "tipologias": ["Fabricação de Cal e Assemelhados"],
        "unidade": "Capacidade Instalada (t/dia)",
        "porte_raw": "Pequeno > 3 < 100\nMédio ≥ 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "C11.1",
        "classe_id": None,
        "grupo_id": "C11",
        "tipologias": ["Metalurgia e Fundição de Metais Ferrosos"],
        "unidade": "Capacidade Instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 10.000\nMédio > 10.000 < 120.000\nGrande > 120.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C11.2",
        "classe_id": None,
        "grupo_id": "C11",
        "tipologias": ["Metalurgia e Fundição de Metais Não Ferrosos"],
        "unidade": "Capacidade Instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 10.000\nMédio > 10.000 < 120.000\nGrande > 120.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C11.3",
        "classe_id": None,
        "grupo_id": "C11",
        "tipologias": ["Metalurgia de Metais Preciosos"],
        "unidade": "Capacidade Instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 5\nMédio ≥ 5 < 10\nGrande > 10",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C11.4",
        "classe_id": None,
        "grupo_id": "C11",
        "tipologias": ["Fabricação de Soldas e Anodos"],
        "unidade": "Capacidade Instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 10.000\nMédio ≥ 10.000 < 30.000\nGrande > 30.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "C12.1",
        "classe_id": None,
        "grupo_id": "C12",
        "tipologias": ["Fabricação de Tubos de Ferro e Aço, Tonéis, Estruturas Metálicas e Semelhantes"],
        "unidade": "Capacidade instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 35.000\nMédio ≥ 35.000 < 140.000\nGrande ≥ 140.000",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "C12.2",
        "classe_id": None,
        "grupo_id": "C12",
        "tipologias": ["Fabricação de Telas e Outros Artigos de Arame", "Ferragens", "Ferramentas de Corte", "Fios Metálicos e Trefilados", "Pregos", "Tachas", "Latas e Tampas e Semelhantes"],
        "unidade": "Capacidade Instalada (t de Produto/Ano)",
        "porte_raw": "Pequeno < 5000\nMédio > 5.000 < 100.000\nGrande ≥ 100.000",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "C13.1",
        "classe_id": None,
        "grupo_id": "C13",
        "tipologias": ["Motores e Turbinas", "Máquinas", "Peças", "Acessórios e equipamentos"],
        "unidade": "Capacidade Instalada (un/mês)",
        "porte_raw": "Pequeno < 20.000\nMédio ≥ 20.000 < 150.000\nGrande > 150.000",
        "ppg": "M",
        "nivel": "C2"
    },
    {
        "id": "C14.1",
        "classe_id": None,
        "grupo_id": "C14",
        "tipologias": ["Equipamentos Para Transmissão e Distribuição de Energia Elétrica"],
        "unidade": "Capacidade Instalada (un/Mês)",
        "porte_raw": "Pequeno > 1.000 < 5.000\nMédio ≥ 5.000 < 50.000\nGrande ≥ 50.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C14.2",
        "classe_id": None,
        "grupo_id": "C14",
        "tipologias": ["Equipamentos Elétricos Industriais", "Aparelhos Eletrodomésticos", "Fabricação de Materiais Elétricos", "Computadores", "Acessórios e Equipamentos De Escritório", "Fabricação de Componentes e Acessórios Eletrônicos ou Equipamentos de Informática"],
        "unidade": "Capacidade Instalada (un/Mês)",
        "porte_raw": "Pequeno > 1.000 < 50.000\nMédio ≥ 50.000 < 400.000\nGrande > 400.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C14.3",
        "classe_id": None,
        "grupo_id": "C14",
        "tipologias": ["Fabricação de Mídias Virgens, Magnéticas e Ópticas"],
        "unidade": "Capacidade Instalada (un/Ano)",
        "porte_raw": "Pequeno > 100.000 < 20.000.000\nMédio > 20.000.000 < 100.000.000\nGrande ≥ 100.000.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C15.1",
        "classe_id": None,
        "grupo_id": "C15",
        "tipologias": ["Fabricação de Centrais Telefônicas", "Equipamentos e Acessórios de Radio Telefonia e Fabricação e Montagem de Televisores Rádios e Sistemas de Som"],
        "unidade": "Capacidade Instalada (un/Mês)",
        "porte_raw": "Pequeno > 1.000 ≤ 50.000\nMédio ≥ 50.000 < 400.000\nGrande ≥ 400.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C16.3.1",
        "classe_id": "C16.3",
        "grupo_id": "C16",
        "tipologias": ["Fabricação e Montagem de Veículos Automotores, Trailers e Semelhantes"],
        "unidade": "Capacidade Instalada (un/Ano)",
        "porte_raw": "Pequeno < 50.000\nMédio ≥ 50.000 < 300.000\nGrande > 300.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "C16.3.2.1",
        "classe_id": "C16.3.2",
        "grupo_id": "C16",
        "tipologias": ["Fabricação e/ou Montagem de Motocicletas e Triciclos"],
        "unidade": "Capacidade Instalada (un/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio > 100.000 < 800.000\nGrande > 800.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C16.3.3",
        "classe_id": "C16.3",
        "grupo_id": "C16",
        "tipologias": ["Fabricação de Bicicletas"],
        "unidade": "Capacidade Instalada (un/Ano)",
        "porte_raw": "Pequeno < 100.000\nMédio > 100.000 < 800.000\nGrande > 800.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C16.3.4",
        "classe_id": "C16.3",
        "grupo_id": "C16",
        "tipologias": ["Fabricação de Carrocerias"],
        "unidade": "Capacidade Instalada (un/Ano)",
        "porte_raw": "Pequeno < 1000\nMédio > 1.000 < 8.000\nGrande > 8.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "C16.4.1",
        "classe_id": "C16.4",
        "grupo_id": "C16",
        "tipologias": ["Fabricação e Montagem de Aeronaves"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequena < 50\nMédia > 50 < 500\nGrande > 500",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "D1.1",
        "classe_id": None,
        "grupo_id": "D1",
        "tipologias": ["Bases Operacionais de Transporte Ferroviários, Aéreo de Cargas, Transportadora de Passageiros e Cargas Não Perigosas"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno < 50\nMédio > 50 < 500\nGrande > 500",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "D2.1",
        "classe_id": None,
        "grupo_id": "D1",
        "tipologias": ["Bases Operacionais de Transportadora de Produtos e/ou Resíduos Perigosos, com Lavagem Interna e/ou Externa"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno < 50\nMédio > 50 < 500\nGrande > 500",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E1.1",
        "classe_id": None,
        "grupo_id": "E1",
        "tipologias": ["Estocagem de Gás Natural"],
        "unidade": "Capacidade de Armazenamento (m³)",
        "porte_raw": "Pequeno < 10.000\nMédio ≥ 10.000 < 100.000\nGrande > 100.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "E1.3",
        "classe_id": None,
        "grupo_id": "E1",
        "tipologias": ["Estação de Custódia (Ponto de Entrega)"],
        "unidade": "Vazão (m³/dia)",
        "porte_raw": "Pequeno < 1.000.000\nMédio > 1.000.000 < 8.000.000\nGrande > 8.000.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "E1.5",
        "classe_id": None,
        "grupo_id": "E1",
        "tipologias": ["Estocagem de GLP Vasilhame (unid)."],
        "unidade": "Vasilhame (unid)",
        "porte_raw": "Pequeno > 10.000 < 50.000\nMédio ≥ 50.000 < 150.000\nGrande > 150.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E2.3",
        "classe_id": None,
        "grupo_id": "E2",
        "tipologias": ["Construção de Linhas de Distribuição de Energia Elétrica > 69 Kv"],
        "unidade": "Extensão (Km)",
        "porte_raw": "Pequeno ≥ 20 < 150\nMédio ≥ 150 < 750\nGrande > 750",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "E2.7",
        "classe_id": None,
        "grupo_id": "E2",
        "tipologias": ["Geração de Energia Solar Fotovoltaica"],
        "unidade": "Área total da Usina Solar instalada (ha)",
        "porte_raw": "Pequeno ≥ 1 < 50\nMédio ≥ 50 < 200\nGrande ≥ 200",
        "ppg": "P",
        "nivel": "C1"
    },
    {
        "id": "E3.1",
        "classe_id": None,
        "grupo_id": "E3",
        "tipologias": ["Terminais de minério"],
        "unidade": "Capacidade de Armazenamento (t)",
        "porte_raw": "Pequeno < 50.000\nMédio ≥ 50.000 < 100.000\nGrande ≥ 100.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E3.3",
        "classe_id": None,
        "grupo_id": "E3",
        "tipologias": ["Terminais de produtos agrícolas industrializados"],
        "unidade": "Capacidade de Armazenamento (t)",
        "porte_raw": "Pequeno < 10.000\nMédio ≥ 10.000 < 40.000\nGrande ≥ 40.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E3.4",
        "classe_id": None,
        "grupo_id": "E3",
        "tipologias": ["Postos de Venda de Gasolina e Outros Combustíveis"],
        "unidade": "Capacidade de Armazenamento de Combustíveis Liquidos (m³) e de Combustíveis Liquidos Mais GNV ou GNC",
        "porte_raw": "Pequeno < 600\nMédio ≥ 600 < 900\nGrande ≥ 900",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "E3.5",
        "classe_id": None,
        "grupo_id": "E3",
        "tipologias": ["Entrepostos Aduaneiros de Produtos Não Perigosos, Terminais de Estocagem e Distribuição de Produtos Não Perigosos e Não Classificados"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno < 50\nMédio ≥ 50 < 500\nGrande > 500",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E4.1",
        "classe_id": None,
        "grupo_id": "E4",
        "tipologias": ["Construção ou Ampliação de Sistema de Abastecimento Público de Água (Captação, Adução, Tratamento, Reservação)"],
        "unidade": "Vazão Média (l/s)",
        "porte_raw": "Pequeno ≥ 0,5 < 50\nMédio ≥ 50 < 600\nGrande ≥ 600",
        "ppg": "P",
        "nivel": "C1"
    },
    {
        "id": "E5.1",
        "classe_id": None,
        "grupo_id": "E5",
        "tipologias": ["Construção ou Ampliação de Sistema de Esgotamento Sanitário (Redes de Coleta, Interceptores, Tratamento e Disposição Final de Esgotos Domésticos)"],
        "unidade": "Vazão Média (l/s)",
        "porte_raw": "Pequeno ≥ 0,5 < 50\nMédio ≥ 50 < 600\nGrande ≥ 600",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "E6.1",
        "classe_id": None,
        "grupo_id": "E6",
        "tipologias": ["Usinas de Compostagem e Triagem de Materiais e Resíduos Urbanos"],
        "unidade": "Quantidade Operada (t/dia)",
        "porte_raw": "Pequeno > 5 < 30\nMédio ≥ 30 < 200\nGrande ≥ 200",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "E6.2",
        "classe_id": None,
        "grupo_id": "E6",
        "tipologias": ["Reciclagem de Materiais Metálicos, Triagem de Materiais Recicláveis (Que Inclua Pelo Menos Uma Etapa do Processo de Industrialização)"],
        "unidade": "Capacidade de Processamento (t/Dia)",
        "porte_raw": "Pequeno ≥ 2 < 6\nMédio > 6 < 20\nGrande ≥ 20",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E6.3",
        "classe_id": None,
        "grupo_id": "E6",
        "tipologias": ["Reciclagem de Papel, Papelão e Similares, Vidros e de Materiais Plásticos"],
        "unidade": "Capacidade Instalada (t/dia)",
        "porte_raw": "Pequeno ≥ 2 < 50\nMédio ≥ 50 < 150\nGrande ≥ 150",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E6.4",
        "classe_id": None,
        "grupo_id": "E6",
        "tipologias": ["Aterros Sanitários"],
        "unidade": "Produção (t/dia)",
        "porte_raw": "Pequeno < 100\nMédio ≥ 100 < 500\nGrande ≥ 500",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "E6.5",
        "classe_id": None,
        "grupo_id": "E6",
        "tipologias": ["Áreas de Bota-Fora"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno > 1 < 20\nMédio ≥ 20 < 100\nGrande ≥ 100",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E9.1",
        "classe_id": None,
        "grupo_id": "E9",
        "tipologias": ["Estações Rádio-Base de Telefonía Celular"],
        "unidade": "Potência do Transmissor (W)",
        "porte_raw": "Pequeno < 1000\nMédio ≥ 1.000 < 10.000\nGrande ≥ 10.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E10.1",
        "classe_id": None,
        "grupo_id": "E10",
        "tipologias": ["Cemitérios"],
        "unidade": "Área Útil (ha)",
        "porte_raw": "Pequeno < 5\nMédio > 5 < 30\nGrande > 30",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E11.1",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Tinturaria e Lavanderias Industrial/ Hospitalar"],
        "unidade": "Número de Unidades Processadas (un/Dia)",
        "porte_raw": "Pequeno < 3000\nMédio ≥ 3.000 < 8.000\nGrande ≥ 8.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E11.2",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Manutenção Industrial, Jateamento, Pintura e Correlatos"],
        "unidade": "Área Construída (ha)",
        "porte_raw": "Pequeno < 0.5\nMédio ≥ 0,5 < 5\nGrande > 5",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E11.3",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Serviços de calderaria, usinagem, solda, tratamento, e revestimento em metais"],
        "unidade": "Área utilizada (ha)",
        "porte_raw": "Pequeno < 0,5\nMédio ≥ 0.5 < 40\nGrande > 40",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E11.4",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Serviços de Descontaminação de Lâmpadas Fluorescentes ou Reciclagem"],
        "unidade": "Capacidade Instalada (un/Mês)",
        "porte_raw": "Pequeno < 220.000\nMédio > 220.000 < 400.000\nGrande > 400.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E11.5",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Concreto e Argamassa"],
        "unidade": "Volume de Produção (t/dia)",
        "porte_raw": "Pequeno ≥ 50 < 200\nMédio > 200 < 1.000\nGrande > 1.000",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "E11.6",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Serviços de Lavagem, Descontaminação e Manutenção de Tanques e Isotanques"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno < 1\nMédio > 1 < 5\nGrande ≥ 5",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "E11.7",
        "classe_id": None,
        "grupo_id": "E11",
        "tipologias": ["Serviços de Britagem, Resíduos da Construção Civil e Outros"],
        "unidade": "Capacidade Instalada (t/ano)",
        "porte_raw": "Pequeno < 180.000\nMédio > 180.000 < 720.000\nGrande > 720.000",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "F1.1",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Complexos Viários (Implantação ou Ampliação de estradas, pontes e afins)"],
        "unidade": "Extensão (Km)",
        "porte_raw": "Pequeno < 100\nMédio > 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "F1.2",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Ferrovias"],
        "unidade": "Extensão (Km)",
        "porte_raw": "Pequeno < 100\nMédio ≥ 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "F1.5",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Marinas e Atracadouros e Instalações de Manutenção de Embarcações"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno < 10\nMédio ≥ 10 < 50\nGrande > 50",
        "ppg": "M",
        "nivel": "C2"
    },
    {
        "id": "F1.6",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Aeroportos"],
        "unidade": "Area Total (ha)",
        "porte_raw": "Pequeno < 100\nMédio: > 100 < 500\nGrande > 500",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "F1.7",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Autódromos e Aeródromos"],
        "unidade": "Área Total construída (ha)",
        "porte_raw": "Pequeno < 10\nMédio ≥ 10 < 50\nGrande > 50",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "F1.8",
        "classe_id": None,
        "grupo_id": "F1",
        "tipologias": ["Metrôs"],
        "unidade": "Extensão (Km)",
        "porte_raw": "Pequeno < 20\nMédio ≥ 20 < 50\nGrande > 50",
        "ppg": "M",
        "nivel": "C2, C3, C5"
    },
    {
        "id": "F2.1",
        "classe_id": None,
        "grupo_id": "F2",
        "tipologias": ["Barragens e Diques"],
        "unidade": "Área de Inundação (ha)",
        "porte_raw": "Pequeno < 200\nMédio ≥ 200 < 1.000\nGrande ≥ 1.000",
        "ppg": "A",
        "nivel": "C4"
    },
    {
        "id": "F3.1",
        "classe_id": None,
        "grupo_id": "F3",
        "tipologias": ["Canais"],
        "unidade": "Vazão (m³/s)",
        "porte_raw": "Pequeno < 2,0\nMédio > 2,0 < 6,0\nGrande ≥ 6,0",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "F4.1",
        "classe_id": None,
        "grupo_id": "F4",
        "tipologias": ["Retificação de Cursos d'Água"],
        "unidade": "Extensão (Km)",
        "porte_raw": "Pequeno < 10\nMédio ≥ 10 < 30\nGrande ≥ 30",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "G1.1",
        "classe_id": None,
        "grupo_id": "G1",
        "tipologias": ["Estádios de Futebol", "Parques Temáticos, de Diversão e de Exposição", "Jardins Botânicos"],
        "unidade": "Área Total (ha)",
        "porte_raw": "Pequeno ≥ 5 < 10\nMédio ≥ 10 < 50\nGrande ≥ 50",
        "ppg": "P",
        "nivel": "C1, C2, C4"
    },
    {
        "id": "G2.1",
        "classe_id": None,
        "grupo_id": "G2",
        "tipologias": ["Complexos Turísticos e Empreendimentos Hoteleiros"],
        "unidade": "Área total (ha)",
        "porte_raw": "Pequeno ≥ 10 < 100\nMédio ≥ 100 < 500\nGrande ≥ 500",
        "ppg": "A",
        "nivel": "C4, C5"
    },
    {
        "id": "G2.2",
        "classe_id": None,
        "grupo_id": "G2",
        "tipologias": ["Parcelamento do Solo (Loteamentos, Desmembramentos)"],
        "unidade": "Área total (ha)",
        "porte_raw": "Pequeno ≥ 10 < 50\nMédio ≥ 50 < 200\nGrande > 200",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "G2.3",
        "classe_id": None,
        "grupo_id": "G2",
        "tipologias": ["Conjuntos Habitacionais"],
        "unidade": "Área total (ha)",
        "porte_raw": "Pequeno ≥ 10 < 50\nMédio ≥ 50 < 200\nGrande > 200",
        "ppg": "M",
        "nivel": "C2, C3"
    },
    {
        "id": "G2.4",
        "classe_id": None,
        "grupo_id": "G2",
        "tipologias": ["Habitação de Interesse Social"],
        "unidade": "Área total (ha)",
        "porte_raw": "Pequeno > 3 < 30\nMédio ≥ 30 < 100\nGrande ≥ 100",
        "ppg": "M",
        "nivel": "C2, C3"
    },
]

@transaction.atomic
def populate_database():

    for data in DIVISOES:
        divisao, created = Divisao.objects.get_or_create(
            codigo=data["id"],
            defaults={"nome": data["nome"]}
        )
        if created:
            pass

    for data in GRUPOS:
        try:
            divisao = Divisao.objects.get(codigo=data["divisao_id"])
            grupo, created = Grupo.objects.get_or_create(
                codigo=data["id"],
                defaults={"nome": data["nome"], "Divisao": divisao}
            )
            if created:
                pass
        except Divisao.DoesNotExist:
            pass

    for data in SUBCLASSES:
        subclasse, created = SubclasseEmpreendimento.objects.get_or_create(
            codigo=data["id"],
            defaults={"nome": data["nome"]}
        )
        if created:
            pass

    total_atividades = len(ATIVIDADES_DATA)
    for i, data in enumerate(ATIVIDADES_DATA):
        try:
            grupo = Grupo.objects.get(codigo=data["grupo_id"])
            classe = None
            if data["classe_id"]:
                classe = SubclasseEmpreendimento.objects.get(codigo=data["classe_id"])

            porte_json_data = parse_porte(data["porte_raw"])
            
            atividade, created = Atividade.objects.update_or_create(
                codigo=data["id"],
                defaults={
                    "classe": classe,
                    "grupo": grupo,
                    "unidade": data["unidade"],
                    "porte": porte_json_data,
                    "ppg": data["ppg"],
                    "nivel": data["nivel"]
                }
            )
            
            TipologiaAtividade.objects.filter(atividade=atividade).delete()
            
            for item in data["tipologias"]:
                nomes_tipologias = [t.strip() for t in item.split(',') if t.strip()]
                    
                for tipologia_nome in nomes_tipologias:
                    tipologia, tip_created = Tipologia.objects.get_or_create(
                        nome=tipologia_nome
                    )
                    
                    if tip_created:
                        pass
                    
                    TipologiaAtividade.objects.get_or_create(
                        tipologia=tipologia,
                        atividade=atividade
                    )

        except Grupo.DoesNotExist:
            pass
        except SubclasseEmpreendimento.DoesNotExist:
            pass
        except Exception as e:
            pass
            
    
if __name__ == "__main__":
    try:
        Divisao.objects.exists()
        populate_database()
    except NameError:
        pass
    except Exception as e:
        pass

def run():
    populate_database()