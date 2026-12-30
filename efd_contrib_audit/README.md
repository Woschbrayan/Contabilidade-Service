# EFD Contribuicoes Audit Engine

Motor de auditoria fiscal para leitura de arquivos `.txt` da EFD Contribuicoes com foco nos registros:

- `M200` (Consolidacao do PIS/Pasep)
- `M600` (Consolidacao da COFINS)
- detalhes: `M210`, `M215`, `M220`, `M610`, `M615`, `M620`

## Objetivos implementados

- Parsing streaming (linha a linha) para suportar arquivos grandes
- Extracao de Receita Bruta e Base de Calculo
- Calculo de diferenca de base tributavel
- Leitura de ajustes (reducao/acrescimo)
- Deteccao de ajuste de ICMS (Tema 69 STF) por descricao/codigo
- Confronto com modulo externo de ICMS
- Geracao de status e alertas de inconsistencias
- Exportacao para CSV e JSON
- Log de processamento para auditoria

## Estrutura

```text
efd_contrib_audit/
  main.py
  models/
    contribuicao.py
    ajuste.py
    alerta.py
  services/
    sped_reader.py
    registro_parser.py
    ajuste_service.py
    icms_service.py
    auditoria_service.py
  utils/
    normalizador.py
    logger.py
  tests/
  examples/
```

## Regras fiscais implementadas

- `DIFERENCA_BASE = soma(VL_REC_BRT) - soma(base ajustada)`, lidas dos registros M210/M610. O M200/M600 nao traz receita nem base.
- A base e o campo 07 (`VL_BC_CONT_AJUS`) no leiaute de 2019 em diante e o campo 04 (`VL_BC_CONT`) antes disso
- Ajuste ICMS identificado por padroes:
  - `ICMS`
  - `EXCLUSAO ICMS`
  - `TEMA 69`
  - `STF`
- Busca case-insensitive e sem acentos
- Se ajuste de ICMS encontrado:
  - status `ICMS_JA_TRATADO`
  - nao confronta modulo externo
  - nao gera alerta
- Sem ajuste de ICMS:
  - consulta `valor_icms` externo por periodo
  - `valor_icms >= diferenca_base` -> `DIFERENCA_COBERTA_PELO_ICMS`
  - `valor_icms < diferenca_base` -> `DIFERENCA_NAO_JUSTIFICADA`

## Status suportados

- `ICMS_JA_TRATADO`
- `DIFERENCA_COBERTA_PELO_ICMS`
- `DIFERENCA_NAO_JUSTIFICADA`

## Como executar

1. Instalar dependencias:

```bash
python3.11 -m pip install -r efd_contrib_audit/requirements.txt
```

2. Rodar auditoria:

```bash
python3 -m efd_contrib_audit.main \
  --sped-file efd_contrib_audit/examples/efd_exemplo.txt \
  --icms-file efd_contrib_audit/examples/icms_externo_exemplo.json \
  --output-dir efd_contrib_audit/output
```

## Saidas

- `relatorio_auditoria.csv`
- `relatorio_auditoria.json`
- `logs_processamento.log`

## Exemplo de relatorio (CSV)

Colunas:

- `Periodo`
- `Registro`
- `Receita Bruta`
- `Base de Calculo`
- `Diferenca`
- `ICMS Encontrado`
- `Base Remanescente`
- `Total Ajustes Reducao`
- `Status`

## Testes

```bash
python3 -m unittest discover -s efd_contrib_audit/tests -p "test_*.py"
```

## Escalabilidade

- Parsing por stream para nao carregar todo arquivo em memoria
- Separacao clara de parser, regra fiscal e integracao externa
- Interface de ICMS desacoplada para trocar por API/DB no futuro
- Arquitetura pronta para paralelismo por arquivo/periodo

