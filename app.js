// Navegação entre páginas
function navigateToPage(pageId) {
    // Esconder todas as páginas
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
        page.style.display = 'none';
    });
    
    // Desselecionar formas
    shapeManager.deselectShape();
    
    // Mostrar a página selecionada
    let targetPage = document.getElementById(pageId);
    
    // Se a página não existe (mês), criar dinamicamente
    if (!targetPage && pageId !== 'homepage' && pageId !== 'tracker-months' && pageId !== 'goals-menu') {
        targetPage = createMonthPage(pageId);
    }
    
    if (targetPage) {
        targetPage.classList.add('active');
        targetPage.style.display = 'block';
        // Carregar conteúdo salvo
        loadPageContent(pageId);
        // Focar no container de notas após um pequeno delay
        setTimeout(() => {
            const notesContainer = targetPage.querySelector('.notes-container');
            if (notesContainer) {
                notesContainer.focus();
                // Carregar formas para esta página
                shapeManager.loadShapes(notesContainer);
            }
        }, 100);
    }
}

function navigateToHome() {
    navigateToPage('homepage');
}

// Event listeners para os cartões do menu
document.addEventListener('DOMContentLoaded', function() {
    // Adicionar event listeners aos cartões
    document.querySelectorAll('.menu-card').forEach(card => {
        card.addEventListener('click', function() {
            const pageId = this.getAttribute('data-page');
            navigateToPage(pageId);
        });
    });
    
    // Adicionar event listeners aos month cards
    document.querySelectorAll('.month-card').forEach(card => {
        card.addEventListener('click', function() {
            const monthId = this.getAttribute('data-month');
            navigateToPage(monthId);
        });
    });
    
    // Adicionar event listeners aos goal cards
    document.querySelectorAll('.goal-card').forEach(card => {
        card.addEventListener('click', function() {
            const pageId = this.getAttribute('data-page');
            navigateToPage(pageId);
        });
    });

    // Carregar conteúdo salvo de todas as páginas
    loadAllContent();

    // Salvar conteúdo automaticamente quando o utilizador escreve
    document.querySelectorAll('.notes-container').forEach(container => {
        // Permitir clicar em qualquer lugar para escrever
        container.addEventListener('click', function(e) {
            // Não interferir se clicar numa forma
            if (e.target.closest('.editable-shape')) {
                return;
            }
            
            // Desselecionar formas
            shapeManager.deselectShape();
            
            // Se o container estiver vazio, criar parágrafo
            if (this.children.length === 0 || (this.children.length === 1 && this.children[0].classList.contains('editable-shape'))) {
                const p = document.createElement('p');
                p.textContent = '\u200B'; // Zero-width space
                this.appendChild(p);
                const range = document.createRange();
                range.setStart(p, 0);
                range.setEnd(p, 0);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                this.focus();
                return;
            }
            
            // Se houver texto, posicionar cursor no ponto mais próximo
            const selection = window.getSelection();
            if (selection.rangeCount === 0 || selection.toString() === '') {
                const range = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
                
                if (range) {
                    selection.removeAllRanges();
                    selection.addRange(range);
                    this.focus();
                } else {
                    // Fallback: criar novo parágrafo no final
                    const p = document.createElement('p');
                    p.textContent = '\u200B';
                    this.appendChild(p);
                    const newRange = document.createRange();
                    newRange.setStart(p, 0);
                    newRange.setEnd(p, 0);
                    selection.removeAllRanges();
                    selection.addRange(newRange);
                    this.focus();
                }
            }
        });
        
        // Touch para escrita
        container.addEventListener('touchend', function(e) {
            if (e.target.closest('.editable-shape')) {
                return;
            }
            
            shapeManager.deselectShape();
            
            if (this.children.length === 0 || (this.children.length === 1 && this.children[0].classList.contains('editable-shape'))) {
                const p = document.createElement('p');
                p.textContent = '\u200B';
                this.appendChild(p);
                const range = document.createRange();
                range.setStart(p, 0);
                range.setEnd(p, 0);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                this.focus();
            }
        });
        
        container.addEventListener('input', function(e) {
            // Não salvar se for input de forma
            if (e.target.classList.contains('shape-text')) {
                shapeManager.saveShapes(this);
                return;
            }
            const pageId = this.closest('.page').id;
            savePageContent(pageId, this.innerHTML);
        });

        // Salvar também quando perde o foco
        container.addEventListener('blur', function(e) {
            if (e.target.classList.contains('shape-text')) {
                shapeManager.saveShapes(this);
                return;
            }
            const pageId = this.closest('.page').id;
            savePageContent(pageId, this.innerHTML);
        });
    });

    // Prevenir comportamento padrão de Enter para manter formatação simples
    document.querySelectorAll('.notes-container').forEach(container => {
        container.addEventListener('keydown', function(e) {
            // Permitir Enter para novas linhas
            if (e.key === 'Enter' && !e.shiftKey) {
                // Comportamento padrão está OK
                return;
            }
        });
    });
});

// Funções de persistência (LocalStorage)
function savePageContent(pageId, content) {
    try {
        // Remover formas do conteúdo (são guardadas separadamente)
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        tempDiv.querySelectorAll('.editable-shape').forEach(shape => shape.remove());
        
        localStorage.setItem(`journal_${pageId}`, tempDiv.innerHTML);
    } catch (e) {
        console.error('Erro ao guardar conteúdo:', e);
    }
}

function loadPageContent(pageId) {
    try {
        const savedContent = localStorage.getItem(`journal_${pageId}`);
        const container = document.querySelector(`#${pageId} .notes-container`);
        if (container && savedContent) {
            // Separar conteúdo de texto e formas
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = savedContent;
            
            // Remover formas do conteúdo (serão carregadas separadamente)
            tempDiv.querySelectorAll('.editable-shape').forEach(shape => shape.remove());
            
            container.innerHTML = tempDiv.innerHTML;
            
            // Carregar formas separadamente
            shapeManager.loadShapes(container);
        } else if (container) {
            // Mesmo sem conteúdo salvo, tentar carregar formas
            shapeManager.loadShapes(container);
        }
    } catch (e) {
        console.error('Erro ao carregar conteúdo:', e);
    }
}

function loadAllContent() {
    const pages = ['finance', 'vault', 'books', 'notes', 'big-goals', 'small-goals', 'todo-list', 'january'];
    const months = ['february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    pages.forEach(pageId => {
        loadPageContent(pageId);
    });
    months.forEach(monthId => {
        loadPageContent(monthId);
    });
}

// Criar página de mês dinamicamente
function createMonthPage(monthId) {
    const monthNames = {
        'january': 'Janeiro',
        'february': 'Fevereiro',
        'march': 'Março',
        'april': 'Abril',
        'may': 'Maio',
        'june': 'Junho',
        'july': 'Julho',
        'august': 'Agosto',
        'september': 'Setembro',
        'october': 'Outubro',
        'november': 'Novembro',
        'december': 'Dezembro'
    };
    
    const monthName = monthNames[monthId] || monthId;
    const januaryPage = document.getElementById('january');
    if (!januaryPage) return null;
    
    // Criar nova página baseada no template de janeiro
    const newPage = januaryPage.cloneNode(true);
    newPage.id = monthId;
    newPage.querySelector('.page-title').textContent = monthName;
    newPage.querySelector('.notes-container').id = `${monthId}-content`;
    newPage.querySelector('.notes-container').setAttribute('data-placeholder', `Escreve as tuas notas de ${monthName} aqui...`);
    newPage.querySelector('.back-button').setAttribute('onclick', "navigateToPage('tracker-months')");
    newPage.style.display = 'none';
    newPage.classList.remove('active');
    
    document.body.appendChild(newPage);
    
    // Adicionar event listeners para salvar
    const container = newPage.querySelector('.notes-container');
    container.addEventListener('input', function() {
        savePageContent(monthId, this.innerHTML);
    });
    container.addEventListener('blur', function() {
        savePageContent(monthId, this.innerHTML);
    });
    
    return newPage;
}

// Funções de formatação de texto
function formatText(command, value = null) {
    document.execCommand(command, false, value);
    // Focar novamente no container de notas
    const activePage = document.querySelector('.page.active');
    if (activePage) {
        const notesContainer = activePage.querySelector('.notes-container');
        if (notesContainer) {
            notesContainer.focus();
        }
    }
}

// Inserir tabela
function insertTable() {
    const activePage = document.querySelector('.page.active');
    if (!activePage) return;
    
    const notesContainer = activePage.querySelector('.notes-container');
    if (!notesContainer) return;
    
    // Perguntar ao utilizador o número de linhas e colunas
    const rows = prompt('Número de linhas:', '3');
    const cols = prompt('Número de colunas:', '3');
    
    if (rows && cols && !isNaN(rows) && !isNaN(cols)) {
        let tableHTML = '<table style="border-collapse: collapse; width: 100%; margin: 20px 0;">';
        
        for (let i = 0; i < parseInt(rows); i++) {
            tableHTML += '<tr>';
            for (let j = 0; j < parseInt(cols); j++) {
                tableHTML += '<td style="border: 1px solid #E8E6E3; padding: 8px; min-width: 100px;">&nbsp;</td>';
            }
            tableHTML += '</tr>';
        }
        
        tableHTML += '</table>';
        
        // Inserir a tabela na posição do cursor
        document.execCommand('insertHTML', false, tableHTML);
        
        // Focar novamente no container
        notesContainer.focus();
    }
}

// Inserir lista de tarefas (checklist)
function insertChecklist() {
    const activePage = document.querySelector('.page.active');
    if (!activePage) return;
    
    const notesContainer = activePage.querySelector('.notes-container');
    if (!notesContainer) return;
    
    const checklistHTML = '<div style="margin: 10px 0;"><input type="checkbox" style="margin-right: 8px;">Tarefa</div>';
    document.execCommand('insertHTML', false, checklistHTML);
    notesContainer.focus();
}

// Abrir diálogo para inserir forma
function openShapeDialog(shapeType) {
    const activePage = document.querySelector('.page.active');
    if (!activePage) return;
    
    const notesContainer = activePage.querySelector('.notes-container');
    if (!notesContainer) return;
    
    // Para linhas, usar dimensões diferentes - largura da página
    const isLine = shapeType === 'line';
    const isRectangle = shapeType === 'rectangle';
    
    // Calcular largura do container para linhas
    const containerWidth = notesContainer.offsetWidth || notesContainer.clientWidth || 800;
    const lineWidth = isLine ? (containerWidth - 40) : 0; // Largura menos margens
    
    // Criar forma usando ShapeManager
    const shapeId = shapeManager.createShape(shapeType, notesContainer, {
        x: isLine ? 20 : 50, // Margem esquerda para linhas
        y: 50,
        width: isLine ? lineWidth : (isRectangle ? 150 : 100),
        height: isLine ? 2 : (isRectangle ? 80 : 100),
        strokeWidth: 2,
        strokeColor: '#2C2C2C',
        fillColor: 'transparent'
    });
    
    notesContainer.focus();
}


// Service Worker Registration (PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(registration => {
                console.log('Service Worker registado com sucesso');
            })
            .catch(error => {
                console.log('Erro ao registar Service Worker:', error);
            });
    });
}

