/**
 * KONDO Transparência & Privacidade — Catálogo Oficial de Documentos
 * Adaptado à Lei n.º 22/11 de Proteção de Dados Pessoais (Angola — APD)
 * e à arquitetura multiempresa e multi-condomínio da plataforma KONDO.
 */

export const KONDO_PRIVACY_CATEGORIES = [
  {
    id: 'privacidade',
    title: 'Privacidade',
    description:
      'Aqui encontrará tudo sobre a nossa política de privacidade, os compromissos relativos à proteção de dados pessoais em Angola (Lei n.º 22/11) e os direitos dos titulares.',
    documents: [
      {
        id: 'politica-privacidade',
        title: 'Política de Privacidade e Proteção de Dados',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Define como a KONDO recolhe, trata, protege e elimina dados pessoais de administradoras, síndicos, porteiros, moradores e visitantes em conformidade com a Lei n.º 22/11 de Angola.',
        sections: [
          {
            heading: '1. Âmbito e Responsabilidade',
            body: 'A KONDO — Gestão Inteligente de Comunidades (NIF 5417208914, Luanda, Angola) atua como Subcontratante (Operadora) no tratamento dos dados inseridos pelas Administradoras e Condomínios (Responsáveis pelo Tratamento) e como Responsável pelos dados recolhidos diretamente no site institucional e canais comerciais.',
          },
          {
            heading: '2. Dados Pessoais Tratados',
            body: 'Tratamos exclusivamente os dados estritamente necessários à operação condominial: identificação (nome, BI, NIF), contactos (e-mail, telemóvel +244), identificação da fracção/unidade, matrícula de viatura, registos de quotas em Kwanzas (Kz) e referências Multicaixa Express, autorizações de visitantes (Passes QR) e estado de registo biométrico.',
          },
          {
            heading: '3. Isolamento Multiempresa e Multi-Condomínio',
            body: 'Todos os registos são logicamente isolados por administradora (organization_id) e por condomínio (condominium_id), com controlo de acessos baseado em perfis (RBAC). Moradores acedem apenas aos dados da sua própria fracção; equipas de portaria não têm acesso a informação financeira.',
          },
          {
            heading: '4. Direitos dos Titulares (Lei n.º 22/11 — APD)',
            body: 'Qualquer titular pode solicitar acesso, retificação, atualização, limitação ou eliminação dos seus dados pessoais, bem como revogar consentimentos, através do e-mail privacidade@kondo.co.ao ou diretamente junto da administração do seu condomínio.',
          },
          {
            heading: '5. Retenção e Segurança',
            body: 'As palavras-passe são armazenadas com hash criptográfico scrypt e salt individual; as sessões utilizam cookies HttpOnly assinados por HMAC-SHA256 e as operações críticas são registadas em trilha de auditoria imutável.',
          },
        ],
      },
      {
        id: 'politica-cookies',
        title: 'Política de Cookies',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Explica quais cookies e mecanismos de armazenamento local são utilizados para autenticação segura, preferências de tema (Claro/Escuro) e desempenho da plataforma.',
        sections: [
          {
            heading: '1. Cookies Estritamente Necessários',
            body: 'Utilizamos o cookie de sessão kondo_sid (HttpOnly, SameSite=Lax, Secure em HTTPS) exclusivamente para manter a sessão autenticada no painel KONDO. Sem este cookie, não é possível aceder às áreas privadas.',
          },
          {
            heading: '2. Preferências de Interface',
            body: 'Guardamos localmente no navegador (localStorage) apenas preferências funcionais como o modo visual escolhido (Claro ou Escuro), o estado recolhido da barra lateral e a posição do botão do assistente KONDO AI.',
          },
          {
            heading: '3. Ausência de Rastreadores Invasivos',
            body: 'A KONDO não comercializa dados de navegação nem injeta pixels publicitários de terceiros dentro dos painéis autenticados de administradoras, síndicos, portaria ou moradores.',
          },
        ],
      },
      {
        id: 'aviso-privacidade-morador',
        title: 'Aviso de Privacidade — KONDO Morador & App',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Resumo transparente para condóminos e residentes sobre como os dados da unidade, Passes QR, encomendas e assembleias digitais funcionam na app.',
        sections: [
          {
            heading: '1. Privacidade da Fracção',
            body: 'Na aplicação KONDO Morador, as suas quotas em Kwanzas, histórico de pagamentos Multicaixa, Passes QR emitidos e encomendas com PIN são visíveis apenas para a sua conta e para os perfis autorizados da gestão do condomínio.',
          },
          {
            heading: '2. Partilha de Passes QR e Encomendas',
            body: 'Ao partilhar um Passe QR via WhatsApp ou apresentar o PIN de levantamento de encomenda na portaria, apenas os dados mínimos de validação de entrada/entrega são apresentados à guarita.',
          },
        ],
      },
    ],
  },
  {
    id: 'termos',
    title: 'Termos',
    description:
      'Aqui encontrará tudo sobre os nossos termos de serviço, regras de utilização dos 6 módulos KONDO e compromissos contratuais com clientes em Angola.',
    documents: [
      {
        id: 'termos-servico',
        title: 'Termos de Serviço KONDO',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Condições gerais de licenciamento SaaS multiempresa, disponibilidade da plataforma, responsabilidades das administradoras e propriedade dos dados.',
        sections: [
          {
            heading: '1. Objeto e Licenciamento',
            body: 'Estes Termos regulam o uso da plataforma KONDO (Web e App PWA/Mobile) disponibilizada em regime de subscrição mensal em Kwanzas (Kz) a administradoras de condomínios e condomínios autónomos em Angola.',
          },
          {
            heading: '2. Propriedade dos Dados',
            body: 'Todos os dados de moradores, balancetes, documentos e registos operacionais pertencem exclusivamente à Administradora / Condomínio contratante. Em caso de encerramento contratual, os dados podem ser exportados de forma estruturada.',
          },
          {
            heading: '3. Uso Adequado e Credenciais',
            body: 'As contas de acesso são individuais e intransmissíveis. A criação, suspensão e revogação de perfis (Síndico, Portaria e Morador) são geridas pela administração com efeito imediato no servidor.',
          },
        ],
      },
      {
        id: 'termos-kondo-pay',
        title: 'Termos de Uso — KONDO Pay (Kwanzas & Multicaixa)',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Regras aplicáveis à emissão de quotas em lote, referências Multicaixa Express, conciliação financeira e estornos auditáveis.',
        sections: [
          {
            heading: '1. Emissão e Referências Multicaixa',
            body: 'O módulo KONDO Pay gera referências de pagamento associadas à Entidade Multicaixa configurada para cada condomínio, permitindo emissão individual ou em lote com trava automática contra duplicação de período.',
          },
          {
            heading: '2. Conciliação e Estorno',
            body: 'Apenas perfis KONDO Admin podem emitir cobranças em lote e efetuar estornos, ficando cada alteração registada com autor, data e hora na auditoria do condomínio.',
          },
        ],
      },
      {
        id: 'termos-kondo-access',
        title: 'Termos de Uso — KONDO Access (Portaria & Biometria)',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Normas para controlo de acessos de visitantes, prestadores de serviço, validação de BI e integração com terminais de reconhecimento facial.',
        sections: [
          {
            heading: '1. Autorização de Visitantes e Prestadores',
            body: 'Cada Passe QR gerado tem identificação única e regista o autor da autorização, hora de entrada e saída na guarita. Passes encerrados não podem ser reutilizados.',
          },
          {
            heading: '2. Dados Biométricos e BI',
            body: 'O registo biométrico facial e a conferência de Bilhete de Identidade (BI) destinam-se exclusivamente à segurança perimetral do condomínio, em conformidade com o regulamento interno aprovado em assembleia.',
          },
        ],
      },
      {
        id: 'termos-kondo-services',
        title: 'Termos de Uso — KONDO Services & Fornecedores',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Condições de utilização da rede homologada de fornecedores técnicos (geradores, elevadores, AVAC, biometria, limpeza e fibra) em Angola.',
        sections: [
          {
            heading: '1. Rede de Parceiros',
            body: 'O módulo KONDO Services facilita a abertura de ordens de serviço diretamente para fornecedores verificados, criando automaticamente o respetivo registo de manutenção no painel do condomínio.',
          },
        ],
      },
    ],
  },
  {
    id: 'compliance',
    title: 'Compliance',
    description:
      'Reunimos num só lugar as nossas diretrizes internas de ética, integridade, prevenção de conflitos de interesses e canal confidencial de denúncias.',
    documents: [
      {
        id: 'codigo-conduta',
        title: 'Código de Conduta e Ética KONDO',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Princípios éticos que orientam colaboradores, parceiros comerciais e fornecedores da KONDO no relacionamento com administradoras e comunidades.',
        sections: [
          {
            heading: '1. Integridade e Transparência',
            body: 'Atuamos com transparência absoluta na prestação de serviços tecnológicos, rejeitando qualquer prática de suborno, favorecimento indevido ou manipulação de dados financeiros condominiais.',
          },
          {
            heading: '2. Confidencialidade',
            body: 'Todos os colaboradores e prestadores com acesso técnico à infraestrutura estão vinculados a acordos estritos de sigilo e ao princípio do menor privilégio.',
          },
        ],
      },
      {
        id: 'politica-compliance',
        title: 'Política de Compliance e Governação',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Estrutura de controlos internos, segregação de funções (RBAC), trava de contexto ativo multi-condomínio e trilhas de auditoria.',
        sections: [
          {
            heading: '1. Segregação de Funções',
            body: 'A plataforma aplica controlo rigoroso por perfil (TENANT_ADMIN, CONDO_MANAGER, STAFF_CONCIERGE e RESIDENT_OWNER) e exige seleção explícita do condomínio ativo antes de qualquer alteração estrutural.',
          },
        ],
      },
      {
        id: 'politica-reportes',
        title: 'Política de Tratamento de Reportes e Denúncias',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Garantias de confidencialidade, não retaliação e prazos de análise para reportes enviados através do Canal de Denúncia KONDO.',
        sections: [
          {
            heading: '1. Confidencialidade e Não Retaliação',
            body: 'Todos os relatos recebidos pelo Canal de Denúncia são tratados com sigilo rigoroso pela equipa de Compliance e Privacidade, com resposta inicial em até 48 horas úteis.',
          },
        ],
      },
    ],
  },
  {
    id: 'seguranca',
    title: 'Segurança',
    description:
      'Levamos a segurança da informação a sério — disponibilizamos a nossa arquitetura de proteção, encriptação e política de divulgação responsável.',
    documents: [
      {
        id: 'politica-seguranca-informacao',
        title: 'Política de Segurança da Informação',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Controlos técnicos em vigor: HTTPS/HSTS, cabeçalhos de segurança no Cloudflare Edge, rate-limiting contra força bruta, proteção anti-IDOR e auditoria.',
        sections: [
          {
            heading: '1. Proteção de Infraestrutura e Sessões',
            body: 'Todo o tráfego é cifrado via TLS/HTTPS com HSTS ativo. A API aplica rate-limiting deslizante por IP contra ataques de força bruta, limite de payload contra DoS e validação instantânea de revogação de contas bloqueadas.',
          },
          {
            heading: '2. Defesa contra Acesso Cruzado (Anti-IDOR)',
            body: 'Cada consulta e escrita no banco Cloudflare D1 valida no servidor a pertença do registo à organization_id e ao condominium_id autorizados para o utilizador autenticado.',
          },
        ],
      },
      {
        id: 'responsible-disclosure',
        title: 'Política de Divulgação Responsável (Security)',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Orientações para investigadores de segurança reportarem eventuais vulnerabilidades de forma ética e coordenada à equipa de engenharia KONDO.',
        sections: [
          {
            heading: '1. Como Reportar uma Vulnerabilidade',
            body: 'Caso identifique qualquer falha potencial de segurança, envie os detalhes técnicos para seguranca@kondo.co.ao evitando explorar dados reais de terceiros. A nossa equipa confirma a receção em até 24 horas úteis.',
          },
        ],
      },
    ],
  },
  {
    id: 'financeiro-juridico',
    title: 'Financeiro & Jurídico',
    description:
      'Documentos contratuais de apoio às administradoras multi-condomínio: acordo de tratamento de dados (DPA), prestação de contas e governação fiscal.',
    documents: [
      {
        id: 'dpa-administradoras',
        title: 'Acordo de Tratamento de Dados Pessoais (DPA)',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Cláusulas padrão de proteção de dados entre a KONDO e as Administradoras de Condomínios para conformidade com auditorias e assembleias.',
        sections: [
          {
            heading: '1. Obrigações da Operadora',
            body: 'A KONDO compromete-se a tratar dados pessoais exclusivamente segundo as instruções documentadas da Administradora, notificando incidentes relevantes de segurança com transparência e celeridade.',
          },
        ],
      },
      {
        id: 'prestacao-contas',
        title: 'Política de Prestação de Contas e Arquivo Fiscal',
        updatedAt: 'Dezembro de 2026',
        summary:
          'Regras de preservação histórica de condomínios arquivados, comprovativos digitais de quotas em Kwanzas e atas de assembleias.',
        sections: [
          {
            heading: '1. Preservação Histórica',
            body: 'Condomínios com histórico financeiro não podem ser eliminados acidentalmente: o arquivamento preserva integralmente balancetes, faturas e trilhas de auditoria para consulta fiscal e legal.',
          },
        ],
      },
    ],
  },
];

export const KONDO_ALL_PRIVACY_DOCS = KONDO_PRIVACY_CATEGORIES.flatMap((cat) =>
  cat.documents.map((doc) => ({ ...doc, categoryId: cat.id, categoryTitle: cat.title }))
);
