# Journal 2026 - Planner Digital

Uma aplicação web minimalista e elegante para organização pessoal, inspirada em journals premium.

## Características

- ✨ Design minimalista e elegante
- 📱 Totalmente responsiva (otimizada para iPhone)
- 💾 Persistência local (dados guardados no navegador)
- 🔒 Privada (todos os dados ficam no teu dispositivo)
- 📲 Instalável como PWA (adicionar ao ecrã inicial)

## Secções

- **GOALS**: Define e acompanha os teus objetivos
- **FINANCE**: Regista e organiza as tuas finanças
- **TRACKER**: Acompanha hábitos e rotinas
- **VAULT**: Guarda notas privadas

## Como usar

1. Abre `index.html` no teu navegador
2. Ou serve através de um servidor local (recomendado para PWA)

### Servir localmente

**Python:**
```bash
python -m http.server 8000
```

**Node.js:**
```bash
npx http-server
```

Depois abre `http://localhost:8000` no navegador.

## Instalar no iPhone

1. Abre a app no Safari
2. Clica no botão de partilhar (quadrado com seta)
3. Seleciona "Adicionar ao Ecrã Inicial"
4. A app aparecerá como uma app nativa no teu iPhone

## Ícones PWA

Para ativar completamente a funcionalidade PWA, precisas de criar dois ícones:
- `icon-192.png` (192x192 pixels)
- `icon-512.png` (512x512 pixels)

Podes usar qualquer gerador de ícones online ou criar os teus próprios. A app funcionará sem eles, mas não aparecerá com ícone personalizado quando instalada.

## Notas

- Todos os dados são guardados localmente no navegador (LocalStorage)
- Os dados são privados e não são enviados para nenhum servidor
- Funciona offline após a primeira visita (graças ao Service Worker)

