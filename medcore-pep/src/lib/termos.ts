// Biblioteca de Termos e Consentimentos do MEDCORE PEP.
//
// Regras (ver docs/BIBLIOTECA_DE_TERMOS/RELATORIO.md):
// - Cada termo informa a origem, a classificação e a situação de validação.
// - Texto de sociedade/órgão é reproduzido sem alteração de conteúdo; apenas os espaços em
//   branco ("____") são preenchidos com dados do cadastro.
// - Modelos redigidos pelo MEDCORE são marcados como "Modelo MEDCORE — pendente de validação
//   profissional" e NUNCA atribuídos a sociedades ou órgãos.
// - Não inserir número de prontuário, leito ou dados de internação.

export type Classificacao = "OFICIAL" | "INSTITUCIONAL" | "INSTITUCIONAL_VALIDADO" | "PENDENTE";

export const CLASSIFICACAO_LABEL: Record<Classificacao, string> = {
  OFICIAL: "A — Modelo oficial",
  INSTITUCIONAL: "B — Modelo institucional",
  INSTITUCIONAL_VALIDADO: "C — Modelo institucional validado",
  PENDENTE: "D — Pendente de localização ou validação",
};

/** Campo que o profissional completa no termo (além dos dados do cadastro). */
export type CampoExtra = { key: string; label: string; placeholder?: string; multiline?: boolean };

export type Termo = {
  id: string;
  nome: string;
  pasta: "GINECOLOGIA_OBSTETRICIA" | "HEMOTERAPIA" | "ANESTESIA_CIRURGIA" | "GASTROENTEROLOGIA_ENDOSCOPIA" | "DERMATOLOGIA" | "TERMOS_GERAIS";
  especialidade: string;
  origem: string;
  classificacao: Classificacao;
  fonte: string | null;
  versao: string;
  dataPublicacao: string | null;
  dataVerificacao: string;
  situacao: string;
  /** Aviso exibido ao profissional antes de usar. */
  aviso: string;
  campos: CampoExtra[];
  /**
   * Texto com marcadores: {{nome}} {{cpf}} {{rg}} {{nascimento}} {{idade}} {{endereco}} {{cidade}} {{uf}}
   * {{medico}} {{crm}} e {{campo:chave}} para os campos extras. Marcador vazio vira "________".
   */
  texto: string;
  /** Assinaturas exigidas ao final do termo. */
  assinaturas: ("paciente" | "medico" | "testemunha")[];
  /** Observação de rodapé da fonte (ex.: rubricar todas as folhas). */
  rodape?: string;
};

export const PASTAS: Record<Termo["pasta"], string> = {
  GINECOLOGIA_OBSTETRICIA: "Ginecologia e Obstetrícia",
  HEMOTERAPIA: "Hemoterapia",
  ANESTESIA_CIRURGIA: "Anestesia e Cirurgia",
  GASTROENTEROLOGIA_ENDOSCOPIA: "Gastroenterologia e Endoscopia",
  DERMATOLOGIA: "Dermatologia e Pequenos Procedimentos",
  TERMOS_GERAIS: "Termos gerais",
};

const VERIF = "2026-12-04";
const AVISO_MEDCORE =
  "Modelo redigido pelo MEDCORE com base na legislação citada. NÃO é modelo oficial de sociedade ou órgão. Revise o texto e, se for o caso, adapte ao protocolo do seu serviço antes de usar.";

export const TERMOS: Termo[] = [
  {
    id: "febrasgo-laqueadura-2023",
    nome: "Termo de consentimento livre e esclarecido — laqueadura tubária",
    pasta: "GINECOLOGIA_OBSTETRICIA",
    especialidade: "Ginecologia e Obstetrícia",
    origem: "FEBRASGO — Federação Brasileira das Associações de Ginecologia e Obstetrícia (TCLE Laqueadura 2023)",
    classificacao: "INSTITUCIONAL",
    fonte: "https://santajoana.com.br/wp-content/uploads/2023/11/TCLE-Laqueadura-2023-1.pdf",
    versao: "TCLE-Laqueadura-2023-1 (arquivo de 17/07/2023)",
    dataPublicacao: "2023",
    dataVerificacao: VERIF,
    situacao:
      "Texto do modelo FEBRASGO 2023, obtido de cópia publicada por instituição (Hospital Santa Joana). O endereço original no site da FEBRASGO (febrasgo.org.br/images/pdfs/TCLE-Laqueadura-2023-1.pdf) retornou 404 em 04/12/2026: confirmar a versão vigente junto à FEBRASGO.",
    aviso:
      "Texto do modelo FEBRASGO 2023 reproduzido sem alteração de conteúdo; o sistema só preenche os espaços em branco. O modelo menciona plano de saúde: em serviço SUS, avalie com a sua instituição. Prazo legal: ao menos 60 dias entre a assinatura e a cirurgia (Lei 9.263/1996, alterada pela Lei 14.443/2022).",
    campos: [{ key: "rg", label: "Cédula de identidade (RG) nº" }],
    texto: `Eu {{nome}}, portadora da cédula de identidade nº {{campo:rg}}, inscrita no CPF sob o nº {{cpf}}, residente e domiciliada na {{endereco}}, na cidade de {{cidade}} Estado do {{uf}}, atualmente com {{idade}} de idade, ciente dos esclarecimento prestados pelo meu médico assistente, Dr. {{medico}}, inscrito no CRM sob o nº {{crm}}, manifesto o desejo de ser submetida a laqueadura tubária por minha livre e espontânea vontade.

Também sei que entre a manifestação de minha vontade (por meio deste documento) e o procedimento cirúrgico deverão se passar ao menos 60 dias, conforme a Lei 9263/1996 alterada pela Lei nº 14.443, de 2 de setembro de 2022 e que, de acordo com a mesma lei, desde que observado esse prazo mínimo, é permitida a laqueadura durante o período do parto;

Antes da operação, foi-me informado que:

- A intervenção de laqueadura tubária consiste na interrupção da continuidade das tubas uterinas, com o objetivo de impedir gravidez;

- Para realização deste procedimento existem várias formas de cirurgia: Laparoscópica – cirurgia realizada por meio de 3 ou 4 pequenos cortes realizados no abdome; Microlaparotomia – que é semelhante a uma cesárea; Vaginal – cirurgia realizada pela vagina; Pós-cesárea (laqueadura tubária no momento da prática de uma cesárea); via periumbilical (logo a seguir do parto vaginal).

- Qualquer cirurgia que venha a ser escolhida necessita de alguma anestesia. O tipo de anestesia será avaliado e escolhido pelo médico assistente e Serviço de Anestesia.

- Embora o método de laqueadura tubária esteja entre os mais efetivos dos métodos de planejamento familiar, sua efetividade não é de 100%. Existe uma porcentagem de falha em torno de 0,41% que independe da paciente ou do médico.

- Como em toda intervenção cirúrgica, existe um risco excepcional de mortalidade derivado do ato cirúrgico e da situação vital de cada paciente.

- A reversão desta cirurgia, ou seja, a recanalização das tubas uterinas, não tem cobertura pelo contrato de plano de saúde vigente nem garantia de sucesso, devendo sempre ser entendido a laqueadura como um procedimento potencialmente irreversível;

- As complicações que poderão surgir são: Intra-operatórias (hemorragias, lesões de órgãos), queimaduras por bisturi elétrico e Pós-operatórias Leves e mais freqüentes (seromas, hemorragias, cistites, anemia e outras) bem como Graves e excepcionais (eventração, apnéia, tromboses, hematomas, pelviperitonites, hemorragia e outras, que podem ter desdobramentos graves) perfurações de órgãos;

- Se no momento do ato cirúrgico surgir algum imprevisto ou necessidade técnica, a equipe médica poderá variar a técnica cirúrgica programada;

- O procedimento planejado da esterilização cirúrgica durante o período de parto (após passado o prazo mínimo de 60 (sessenta) dias entre a manifestação da minha vontade e o parto) poderá sofrer mudanças de técnica ou postergado, devido a condições médicas, técnicas ou de estrutura assistencial da maternidade.

- Por se tratar a Medicina de ciência com múltiplas variáveis, do meu próprio corpo, de dificuldades ou indicações e contra-indicações que podem se apresentar no momento, caso não seja possível realizar a laqueadura, entendo que a fundamentação será registrada em prontuário e a equipe médica me orientará outro método para evitar gravidez que seja aplicável ao meu caso;

- Existem outros métodos de contracepção que não são irreversíveis como os Métodos de barreira, Anticoncepção hormonal, Dispositivos intrauterinos (DIU), Implantes e Métodos naturais;

Entendo também que o desejo de laqueadura não significa jamais a indicação absoluta de cesárea, haja vista as outras técnicas descritas para a laqueadura pós- parto que podem ser aplicadas no caso de parto via vaginal, e que é proibido pela Lei realizar cesárea para fim exclusivo de esterilização;

Tenho ciência, conforme disposto no Art. 11 da Lei 9263/1996, que toda esterilização cirúrgica será objeto de notificação compulsória à direção do Sistema Único de Saúde;

Entendi as explicações que me foram prestadas, em linguagem clara e simples, esclarecendo-me todas as dúvidas que me ocorreram.

Também entendi que, a qualquer momento, antes que o procedimento de laqueadura tubária se realize e sem necessidade de dar nenhuma explicação, poderei revogar o consentimento que agora presto. Assim, declaro que estou satisfeita com as informações recebidas e que compreendo o alcance e os riscos do tratamento.

Consinto, portanto, ao (a) médico (a) a realizar o(s) procedimento(s) e permito que utilize seu julgamento técnico para que sejam alcançados os melhores resultados possíveis através dos recursos conhecidos na atualidade pela Medicina e disponíveis no local onde se realiza o(s) tratamento(s).

Confirmo que recebi explicações, li, compreendi e concordo com os itens acima referidos e apesar de ter entendido as explicações que me foram prestadas, de terem sido esclarecidas todas as dúvidas e estando plenamente satisfeito (a) com as informações recebidas RESERVO-ME o direito de revogar este consentimento antes que o procedimento, objeto deste documento, se realize.`,
    assinaturas: ["paciente", "medico"],
    rodape: "O termo deve ser rubricado em todas as folhas pela paciente e pelo médico.",
  },
  {
    id: "medcore-transfusao",
    nome: "Termo de consentimento para transfusão de sangue e hemocomponentes",
    pasta: "HEMOTERAPIA",
    especialidade: "Hemoterapia",
    origem: "MEDCORE PEP (redação própria)",
    classificacao: "PENDENTE",
    fonte: null,
    versao: "MEDCORE 1.0",
    dataPublicacao: null,
    dataVerificacao: VERIF,
    situacao:
      "Não foi localizado modelo oficial de termo para o RECEPTOR publicado pelo Ministério da Saúde ou pela ANVISA (a RDC ANVISA 34/2014 trata do termo do DOADOR). Há modelos institucionais (ex.: Beneficência Portuguesa, InCor-USP, Unimed-BH) listados em docs/BIBLIOTECA_DE_TERMOS/RELATORIO.md. Texto redigido pelo MEDCORE: pendente de validação profissional e do serviço de hemoterapia.",
    aviso: AVISO_MEDCORE + " Em caso de urgência com risco de morte, siga o protocolo do serviço e registre em prontuário.",
    campos: [
      { key: "hemocomponente", label: "Hemocomponente(s) indicado(s)", placeholder: "Ex.: concentrado de hemácias" },
      { key: "indicacao", label: "Indicação clínica", multiline: true },
    ],
    texto: `Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que fui informado(a) pelo(a) médico(a) {{medico}} ({{crm}}), em linguagem clara, sobre a indicação de transfusão de {{campo:hemocomponente}}.

Indicação clínica: {{campo:indicacao}}

Fui esclarecido(a) de que:

1. A transfusão consiste na administração, pela veia, de sangue ou de componentes do sangue (como hemácias, plaquetas, plasma ou crioprecipitado) obtidos de doadores voluntários, triados e testados conforme as normas sanitárias brasileiras.

2. O benefício esperado é corrigir ou prevenir a falta do componente do sangue indicado, reduzindo riscos à minha saúde e à minha vida.

3. Mesmo com todos os cuidados e testes exigidos, a transfusão tem riscos, em geral pouco frequentes: reações febris ou alérgicas (coceira, manchas na pele), sobrecarga de volume, reações hemolíticas, lesão pulmonar relacionada à transfusão, contaminação bacteriana e, raramente, transmissão de infecções (como hepatites B e C, HIV, HTLV, sífilis e doença de Chagas) não detectadas nos testes pelo período de janela imunológica.

4. Serei acompanhado(a) durante e após a transfusão, e as reações eventuais serão tratadas e notificadas.

5. Quando aplicáveis ao meu caso, foram discutidas as alternativas à transfusão e as consequências de não realizá-la.

6. Tive a oportunidade de fazer perguntas, que foram respondidas de forma satisfatória, e sei que posso retirar este consentimento antes do início da transfusão.

Diante do exposto, de forma livre e esclarecida, AUTORIZO a realização da(s) transfusão(ões) indicada(s) durante este tratamento.`,
    assinaturas: ["paciente", "medico", "testemunha"],
  },
  {
    id: "medcore-recusa-transfusao",
    nome: "Termo de recusa de transfusão de sangue e hemocomponentes",
    pasta: "HEMOTERAPIA",
    especialidade: "Hemoterapia",
    origem: "MEDCORE PEP (redação própria)",
    classificacao: "PENDENTE",
    fonte: null,
    versao: "MEDCORE 1.0",
    dataPublicacao: null,
    dataVerificacao: VERIF,
    situacao: "Modelo oficial não localizado. Redação MEDCORE pendente de validação profissional e jurídica (inclusive sobre limites da recusa em situações de risco iminente de morte e em pacientes menores de idade).",
    aviso: AVISO_MEDCORE + " Recusa por paciente menor de idade ou em risco iminente de morte exige avaliação específica e registro detalhado em prontuário.",
    campos: [
      { key: "hemocomponente", label: "Hemocomponente(s) indicado(s)" },
      { key: "motivo", label: "Motivo informado pelo(a) paciente (opcional)", multiline: true },
    ],
    texto: `Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que o(a) médico(a) {{medico}} ({{crm}}) me explicou, em linguagem clara, a indicação de transfusão de {{campo:hemocomponente}} no meu tratamento, os benefícios esperados, as alternativas disponíveis e os riscos de não realizá-la, incluindo agravamento do meu estado de saúde, sequelas e risco de morte.

Mesmo tendo compreendido essas informações e tendo minhas dúvidas respondidas, de forma livre e consciente, RECUSO a transfusão indicada.

Motivo informado (opcional): {{campo:motivo}}

Estou ciente de que posso rever esta decisão a qualquer momento, comunicando a equipe responsável, e de que continuarei recebendo os demais cuidados disponíveis.`,
    assinaturas: ["paciente", "medico", "testemunha"],
  },
  {
    id: "medcore-tcle-procedimento",
    nome: "Termo de consentimento livre e esclarecido — procedimento (modelo geral)",
    pasta: "TERMOS_GERAIS",
    especialidade: "Geral",
    origem: "MEDCORE PEP (redação própria, baseada no Código de Ética Médica, arts. 22 e 34)",
    classificacao: "PENDENTE",
    fonte: "https://portal.cfm.org.br/images/PDF/cem2019.pdf",
    versao: "MEDCORE 1.0",
    dataPublicacao: null,
    dataVerificacao: VERIF,
    situacao: "Modelo geral redigido pelo MEDCORE com os elementos do consentimento (descrição, finalidade, benefícios, riscos, alternativas, consequências da não realização). Pendente de validação profissional.",
    aviso: AVISO_MEDCORE,
    campos: [
      { key: "procedimento", label: "Procedimento", placeholder: "Ex.: biópsia de pele" },
      { key: "finalidade", label: "Indicação e finalidade", multiline: true },
      { key: "beneficios", label: "Benefícios esperados", multiline: true },
      { key: "riscos", label: "Riscos e complicações possíveis", multiline: true },
      { key: "alternativas", label: "Alternativas disponíveis", multiline: true },
      { key: "naoRealizacao", label: "Consequências da não realização", multiline: true },
    ],
    texto: `Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que fui informado(a) pelo(a) médico(a) {{medico}} ({{crm}}), de forma clara e em linguagem acessível, sobre o procedimento abaixo.

Procedimento: {{campo:procedimento}}

Indicação e finalidade: {{campo:finalidade}}

Benefícios esperados: {{campo:beneficios}}

Riscos e complicações possíveis: {{campo:riscos}}

Alternativas disponíveis: {{campo:alternativas}}

Consequências da não realização: {{campo:naoRealizacao}}

Tive a oportunidade de fazer perguntas, que foram respondidas de forma satisfatória. Sei que posso retirar este consentimento a qualquer momento antes da realização do procedimento, sem prejuízo do meu atendimento.

Assim, de forma livre e esclarecida, AUTORIZO a realização do procedimento descrito.`,
    assinaturas: ["paciente", "medico"],
  },
  {
    id: "medcore-recusa",
    nome: "Termo de recusa de procedimento ou tratamento",
    pasta: "TERMOS_GERAIS",
    especialidade: "Geral",
    origem: "MEDCORE PEP (redação própria)",
    classificacao: "PENDENTE",
    fonte: null,
    versao: "MEDCORE 1.0",
    dataPublicacao: null,
    dataVerificacao: VERIF,
    situacao: "Modelo oficial não localizado. Redação MEDCORE pendente de validação profissional.",
    aviso: AVISO_MEDCORE,
    campos: [
      { key: "procedimento", label: "Procedimento / tratamento recusado" },
      { key: "riscos", label: "Riscos da recusa explicados", multiline: true },
    ],
    texto: `Eu, {{nome}}, CPF {{cpf}}, nascido(a) em {{nascimento}}, declaro que o(a) médico(a) {{medico}} ({{crm}}) me explicou, em linguagem clara, a indicação de {{campo:procedimento}}, os benefícios esperados, as alternativas e os riscos de não realizá-lo, especialmente: {{campo:riscos}}

Tendo compreendido essas informações e tido minhas dúvidas respondidas, de forma livre e consciente, RECUSO o procedimento/tratamento indicado.

Estou ciente de que posso rever esta decisão a qualquer momento e de que continuarei recebendo os demais cuidados disponíveis.`,
    assinaturas: ["paciente", "medico", "testemunha"],
  },
  {
    id: "medcore-uso-imagem",
    nome: "Termo de autorização de uso de imagem",
    pasta: "TERMOS_GERAIS",
    especialidade: "Geral",
    origem: "MEDCORE PEP (redação própria)",
    classificacao: "PENDENTE",
    fonte: null,
    versao: "MEDCORE 1.0",
    dataPublicacao: null,
    dataVerificacao: VERIF,
    situacao: "Redação MEDCORE pendente de validação profissional e jurídica (LGPD — Lei 13.709/2018).",
    aviso: AVISO_MEDCORE,
    campos: [
      { key: "finalidade", label: "Finalidade do uso da imagem", placeholder: "Ex.: registro em prontuário / ensino, sem identificação" },
    ],
    texto: `Eu, {{nome}}, CPF {{cpf}}, AUTORIZO o registro de imagens (fotografias ou vídeos) relacionadas ao meu atendimento pelo(a) médico(a) {{medico}} ({{crm}}), exclusivamente para a seguinte finalidade: {{campo:finalidade}}

As imagens serão armazenadas com sigilo e não serão divulgadas de forma que permita a minha identificação, salvo nova autorização expressa. Fui informado(a) de que posso revogar esta autorização a qualquer momento.`,
    assinaturas: ["paciente", "medico"],
  },
];

export function termoById(id: string) {
  return TERMOS.find((t) => t.id === id) ?? null;
}

export type DadosTermo = Partial<Record<"nome" | "cpf" | "nascimento" | "idade" | "endereco" | "cidade" | "uf" | "medico" | "crm", string>> & { campos?: Record<string, string> };

const BLANK = "________________";

/** Preenche os marcadores do termo. */
export function preencherTermo(texto: string, d: DadosTermo) {
  return texto.replace(/\{\{(campo:)?([a-zA-Z]+)\}\}/g, (_, campo, k, off: number) => {
    const v = campo ? d.campos?.[k] : (d as Record<string, string | undefined>)[k];
    let out = v && String(v).trim() ? String(v).trim() : BLANK;
    // "inscrito no CRM sob o nº {{crm}}": evita repetir a sigla ("CRM ... nº CRM 00000").
    if (k === "crm" && out !== BLANK && /(CRM|COREN|conselho)[^{}]{0,20}n[ºo°]\s*$/i.test(texto.slice(Math.max(0, off - 40), off))) out = out.replace(/^[A-Z]+\s+/, "");
    return out;
  });
}
