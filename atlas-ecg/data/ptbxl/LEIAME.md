# ECGs reais — PTB-XL (subconjunto)

Registros de 500 Hz (formato WFDB 16) copiados **sem alteração** de:

- Wagner P, Strodthoff N, Bousseljot R, Samek W, Schaeffter T. *PTB-XL, a large publicly available electrocardiography dataset* (versão 1.0.3). PhysioNet, 2022. https://doi.org/10.13026/kfzx-aw45
- Goldberger AL, et al. *PhysioBank, PhysioToolkit, and PhysioNet*. Circulation. 2000;101(23):e215–e220.

Licença: **Creative Commons Attribution 4.0 International (CC BY 4.0)**, https://creativecommons.org/licenses/by/4.0/ ; licença conferida na página do projeto na PhysioNet em 05/12/2026.

Medidas automáticas citadas nas legendas: PTB-XL+ v1.0.1, arquivo `features/12sl_features.csv` (algoritmo GE 12SL). Strodthoff N, et al. Sci Data. 2023;10:279. https://doi.org/10.1038/s41597-023-02153-8 (CC BY 4.0).

`selecao.json` registra, para cada padrão: o `ecg_id`, a anotação SCP-ECG, o laudo original do registro, o estágio de infarto anotado e as medidas 12SL.

**Alterações feitas para exibição:** só a remoção da oscilação de linha de base (mediana móvel de 200 ms e 600 ms), aplicada no momento de desenhar a figura. Os arquivos aqui guardados são os originais.

**Critérios de seleção:** anotação do padrão com probabilidade 100; validação humana; sem marcação de ruído, deriva ou problema de eletrodo. A escolha final foi visual, priorizando o traçado mais didático entre os 5 primeiros candidatos de cada padrão.
