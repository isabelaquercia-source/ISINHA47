export const tools = [
 {name:'Devin',initial:'d',color:'#c2ed87',type:'Agentes',best:'Delegar uma tarefa e revisar o resultado em um PR.',where:'Desktop, terminal e nuvem',url:'https://devin.ai',scores:[5,5,3,3,4]},
 {name:'OpenAI Codex',initial:'O',color:'#c7ded4',type:'Agentes',best:'Implementar e corrigir código em repositórios.',where:'App, terminal, extensão e web',url:'https://openai.com/codex/',scores:[5,5,3,4,4]},
 {name:'Claude Code',initial:'✳',color:'#edc4ab',type:'Agentes',best:'Depurar e refatorar mudanças em vários arquivos.',where:'Terminal, IDE, desktop e web',url:'https://claude.com/product/claude-code',scores:[5,4,3,4,4]},
 {name:'VS Code + Copilot',initial:'⌘',color:'#a9d2f6',type:'Editores',best:'Evoluir projetos dentro do próprio editor.',where:'IDE local e serviços remotos',url:'https://github.com/features/copilot',scores:[5,4,4,5,4]},
 {name:'Google Antigravity',initial:'A',color:'#c6c8f7',type:'Agentes',best:'Coordenar etapas e conferir resultados no navegador.',where:'App, terminal e extensões',url:'https://antigravity.google/',scores:[5,5,3,5,4]},
 {name:'Google AI Studio',initial:'✧',color:'#b5cef3',type:'Criadores de apps',best:'Prototipar aplicações com os modelos Gemini.',where:'Navegador e Google Cloud',url:'https://aistudio.google.com/',scores:[4,4,5,4,5]},
 {name:'Bolt.new',initial:'ϟ',color:'#efe9a6',type:'Criadores de apps',best:'Criar um MVP web com prévia e código exportável.',where:'Navegador',url:'https://bolt.new/',scores:[4,4,5,4,5]},
 {name:'Z.ai',initial:'Z',color:'#c9cdf0',type:'Agentes',best:'Usar modelos GLM com um agente compatível.',where:'API e cliente de sua escolha',url:'https://z.ai/',scores:[4,4,3,4,4]},
 {name:'Base44',initial:'b',color:'#ffd3b4',type:'Criadores de apps',best:'Montar ferramentas internas com dados e autenticação.',where:'Navegador e infraestrutura gerenciada',url:'https://base44.com/',scores:[3,4,5,4,5]},
 {name:'Qwen',initial:'Q',color:'#d4c3f4',type:'Chats',best:'Aprender, comparar soluções e criar rascunhos.',where:'Web e aplicativos',url:'https://chat.qwen.ai/',scores:[3,2,5,5,2]},
 {name:'Qwen Code',initial:'Q_',color:'#c4b7e7',type:'Agentes',best:'Personalizar o provedor no fluxo de terminal.',where:'Terminal e integrações',url:'https://github.com/QwenLM/qwen-code',scores:[4,4,3,4,4]},
 {name:'Grok',initial:'𝕏',color:'#d3d5db',type:'Chats',best:'Tirar dúvidas e pesquisar informações.',where:'Web e aplicativos',url:'https://grok.com/',scores:[3,2,5,4,2]},
 {name:'Grok Build',initial:'↗',color:'#c1d1d3',type:'Editores',best:'Desenvolver em repositórios com um editor agente.',where:'App, terminal e nuvem',url:'https://grok.com/',scores:[5,5,3,4,4]},
 {name:'ChatGPT',initial:'◎',color:'#b8ded0',type:'Chats',best:'Aprender, depurar exemplos e especificar tarefas.',where:'Web, desktop e celular',url:'https://chatgpt.com/',scores:[4,2,5,5,3]},
 {name:'Claude',initial:'✳',color:'#ebc9b8',type:'Chats',best:'Revisar código e discutir arquitetura.',where:'Web, desktop e celular',url:'https://claude.ai/',scores:[4,2,5,4,3]},
 {name:'Gemini',initial:'✦',color:'#bdd2f4',type:'Chats',best:'Aprender e prototipar ideias no Canvas.',where:'Web e aplicativos',url:'https://gemini.google.com/',scores:[4,2,5,5,3]},
 {name:'Mistral Vibe',initial:'M',color:'#f1c6a6',type:'Agentes',best:'Explorar um terminal configurável com modelos abertos.',where:'Terminal e integrações',url:'https://mistral.ai/',scores:[4,4,3,4,4]}
];
export const metrics=['Código','Autonomia','Iniciantes','Custo-benefício','Full-stack'];
export const missions=[
 {id:'interface',icon:'layout',title:'Da ideia à interface',tag:'CRIAR',color:'lime',description:'Transforme uma ideia em uma página que você pode editar e levar com você.',time:'2 min',steps:['Escolha um ponto de partida no laboratório.','Personalize texto, cor e aparência.','Exporte seu HTML e abra no navegador.'],route:'laboratorio',cta:'Abrir laboratório'},
 {id:'decisao',icon:'sliders',title:'Encontre sua ferramenta',tag:'DECIDIR',color:'lavender',description:'Compare ferramentas pelo que importa para o seu jeito de trabalhar.',time:'3 min',steps:['Filtre entre agentes, editores, chats e criadores.','Selecione até três ferramentas.','Abra a comparação lado a lado.'],route:'comparador',cta:'Abrir radar'},
 {id:'delegar',icon:'terminal',title:'Delegue com clareza',tag:'DELEGAR',color:'peach',description:'Troque um pedido vago por uma tarefa com contexto e critério de pronto.',time:'2 min',steps:['Escolha o tipo de entrega.','Descreva seu objetivo e o contexto.','Selecione critérios e copie seu prompt.'],route:'prompts',cta:'Criar meu prompt'}
];
