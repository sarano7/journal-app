// Sistema de Formas Editáveis - Similar ao Canva
class ShapeManager {
    constructor() {
        this.shapes = new Map();
        this.selectedShape = null;
        this.nextZIndex = 1000;
        this.isDragging = false;
        this.isResizing = false;
        this.resizeHandle = null;
        this.dragStart = { x: 0, y: 0 };
        this.shapeStart = { x: 0, y: 0, width: 0, height: 0 };
        this.currentPageId = null;
    }

    // Criar nova forma
    createShape(type, container, options = {}) {
        const shapeId = 'shape-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        const shape = {
            id: shapeId,
            type: type,
            x: options.x || 50,
            y: options.y || 50,
            width: options.width || 100,
            height: options.height || 100,
            strokeWidth: options.strokeWidth || 2,
            strokeColor: options.strokeColor || '#2C2C2C',
            fillColor: options.fillColor || 'transparent',
            zIndex: this.nextZIndex++,
            text: options.text || '',
            locked: false
        };

        this.shapes.set(shapeId, shape);
        this.renderShape(shape, container);
        this.selectShape(shapeId);
        this.saveShapes(container);
        return shapeId;
    }

    // Renderizar forma
    renderShape(shape, container) {
        let shapeElement = document.getElementById(shape.id);
        
        if (!shapeElement) {
            shapeElement = document.createElement('div');
            shapeElement.className = 'editable-shape';
            shapeElement.id = shape.id;
            // Inserir no início do container para garantir z-index correto
            if (container.firstChild) {
                container.insertBefore(shapeElement, container.firstChild);
            } else {
                container.appendChild(shapeElement);
            }
        }

        // Posição e tamanho
        shapeElement.style.position = 'absolute';
        shapeElement.style.left = shape.x + 'px';
        shapeElement.style.top = shape.y + 'px';
        shapeElement.style.width = shape.width + 'px';
        shapeElement.style.height = shape.height + 'px';
        shapeElement.style.zIndex = shape.zIndex;
        shapeElement.style.cursor = 'move';
        shapeElement.dataset.shapeId = shape.id;

        // SVG interno
        let svg = shapeElement.querySelector('svg');
        if (!svg) {
            svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('width', '100%');
            svg.setAttribute('height', '100%');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('preserveAspectRatio', 'none'); // Permite esticar as formas
            svg.style.pointerEvents = 'none';
            shapeElement.appendChild(svg);
        } else {
            // Garantir que preserveAspectRatio está definido
            svg.setAttribute('preserveAspectRatio', 'none');
        }

        // Limpar conteúdo SVG
        svg.innerHTML = '';

        // Desenhar forma baseada no tipo
        const shapePath = this.getShapePath(shape.type);
        const pathElement = document.createElementNS('http://www.w3.org/2000/svg', shapePath.tag);
        
        Object.keys(shapePath.attrs).forEach(key => {
            pathElement.setAttribute(key, shapePath.attrs[key]);
        });
        
        pathElement.setAttribute('stroke', shape.strokeColor);
        pathElement.setAttribute('stroke-width', shape.strokeWidth);
        
            // Linhas sempre têm fill='none'
            if (shape.type === 'line') {
                pathElement.setAttribute('fill', 'none');
            } else {
                pathElement.setAttribute('fill', shape.fillColor);
            }
        
        svg.appendChild(pathElement);

        // Área de texto (não para linhas)
        if (shape.type !== 'line') {
            let textArea = shapeElement.querySelector('.shape-text');
            if (!textArea) {
                textArea = document.createElement('div');
                textArea.className = 'shape-text';
                textArea.contentEditable = true;
                textArea.style.position = 'absolute';
                textArea.style.top = '50%';
                textArea.style.left = '50%';
                textArea.style.transform = 'translate(-50%, -50%)';
                textArea.style.width = '80%';
                textArea.style.height = '80%';
                textArea.style.textAlign = 'center';
                textArea.style.display = 'flex';
                textArea.style.alignItems = 'center';
                textArea.style.justifyContent = 'center';
                textArea.style.background = 'transparent';
                textArea.style.border = 'none';
                textArea.style.outline = 'none';
                textArea.style.fontSize = '14px';
                textArea.style.color = shape.strokeColor;
                textArea.style.overflow = 'auto';
                textArea.style.wordWrap = 'break-word';
                shapeElement.appendChild(textArea);
            }
            
            textArea.textContent = shape.text;
            textArea.style.color = shape.strokeColor;
        } else {
            // Para linhas, altura fixa
            shapeElement.style.height = '2px';
            shape.height = 2;
        }

        // Handles de resize (apenas 2 handles para linhas: início e fim)
        // Setas também usam handles normais (8 handles) para poderem ser esticadas
        if (shape.type === 'line') {
            this.updateLineHandles(shapeElement);
        } else {
            this.updateResizeHandles(shapeElement);
        }

        // Event listeners
        this.attachShapeEvents(shapeElement, shape);
        
        // Garantir que a forma está acima do texto
        shapeElement.style.pointerEvents = 'auto';
    }

    // Obter path SVG baseado no tipo
    getShapePath(type) {
        switch(type) {
            case 'square':
                return {
                    tag: 'rect',
                    attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' }
                };
            case 'rectangle':
                return {
                    tag: 'rect',
                    attrs: { x: '3', y: '5', width: '18', height: '14', rx: '2' }
                };
            case 'circle':
                return {
                    tag: 'circle',
                    attrs: { cx: '12', cy: '12', r: '9' }
                };
            case 'ellipse':
                return {
                    tag: 'ellipse',
                    attrs: { cx: '12', cy: '12', rx: '9', ry: '6' }
                };
            case 'triangle':
                return {
                    tag: 'path',
                    attrs: { d: 'M12 2L2 22h20L12 2z' }
                };
            case 'diamond':
            case 'losango':
                return {
                    tag: 'path',
                    attrs: { d: 'M12 2L22 12L12 22L2 12Z' }
                };
            case 'star':
                return {
                    tag: 'path',
                    attrs: { d: 'M12 2L14.5 8.5L21 9.5L16 14L17.5 20.5L12 17L6.5 20.5L8 14L3 9.5L9.5 8.5Z' }
                };
            case 'line':
                return {
                    tag: 'line',
                    attrs: { x1: '2', y1: '12', x2: '22', y2: '12' }
                };
            default:
                return {
                    tag: 'rect',
                    attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' }
                };
        }
    }

    // Atualizar SVG após redimensionamento
    updateShapeSVG(shapeElement, shape) {
        const svg = shapeElement.querySelector('svg');
        if (!svg) return;
        
        // Garantir que preserveAspectRatio está definido para permitir esticar
        svg.setAttribute('preserveAspectRatio', 'none');
        
        // O SVG já está configurado com width: 100% e height: 100%
        // e viewBox: 0 0 24 24, então ele se ajusta automaticamente
        // Apenas precisamos garantir que as propriedades estão corretas
        const pathElement = svg.querySelector('rect, circle, ellipse, path, line');
        if (pathElement) {
            pathElement.setAttribute('stroke', shape.strokeColor);
            pathElement.setAttribute('stroke-width', shape.strokeWidth);
            
            // Linhas sempre têm fill='none'
            if (shape.type === 'line') {
                pathElement.setAttribute('fill', 'none');
            } else {
                pathElement.setAttribute('fill', shape.fillColor);
            }
        }
    }

    // Atualizar handles de resize
    updateResizeHandles(shapeElement) {
        // Remover handles existentes
        shapeElement.querySelectorAll('.resize-handle').forEach(h => h.remove());

        // Criar 8 handles (cantos + laterais)
        const positions = [
            { pos: 'nw', x: '0%', y: '0%', cursor: 'nwse-resize' },
            { pos: 'n', x: '50%', y: '0%', cursor: 'ns-resize' },
            { pos: 'ne', x: '100%', y: '0%', cursor: 'nesw-resize' },
            { pos: 'e', x: '100%', y: '50%', cursor: 'ew-resize' },
            { pos: 'se', x: '100%', y: '100%', cursor: 'nwse-resize' },
            { pos: 's', x: '50%', y: '100%', cursor: 'ns-resize' },
            { pos: 'sw', x: '0%', y: '100%', cursor: 'nesw-resize' },
            { pos: 'w', x: '0%', y: '50%', cursor: 'ew-resize' }
        ];

        positions.forEach(pos => {
            const handle = document.createElement('div');
            handle.className = 'resize-handle';
            handle.dataset.position = pos.pos;
            handle.style.position = 'absolute';
            handle.style.left = pos.x;
            handle.style.top = pos.y;
            handle.style.transform = 'translate(-50%, -50%)';
            handle.style.width = '12px';
            handle.style.height = '12px';
            handle.style.background = '#2C2C2C';
            handle.style.border = '2px solid white';
            handle.style.borderRadius = '50%';
            handle.style.cursor = pos.cursor;
            handle.style.display = this.selectedShape === shapeElement.dataset.shapeId ? 'block' : 'none';
            handle.style.zIndex = '10000';
            shapeElement.appendChild(handle);
        });
    }

    // Anexar eventos à forma
    attachShapeEvents(shapeElement, shape) {
        // Click para selecionar
        shapeElement.addEventListener('click', (e) => {
            if (e.target.classList.contains('resize-handle')) return;
            if (e.target.classList.contains('shape-text')) {
                e.stopPropagation();
                this.selectShape(shape.id);
                return;
            }
            e.stopPropagation();
            e.preventDefault();
            this.selectShape(shape.id);
        });
        
        // Touch para selecionar
        shapeElement.addEventListener('touchstart', (e) => {
            if (e.target.classList.contains('resize-handle')) return;
            if (e.target.classList.contains('shape-text')) {
                e.stopPropagation();
                this.selectShape(shape.id);
                return;
            }
            e.stopPropagation();
            this.selectShape(shape.id);
        });

        // Drag - apenas no corpo da forma, não no texto
        shapeElement.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('resize-handle')) return;
            if (e.target.classList.contains('shape-text')) {
                // Permitir edição de texto, mas não drag
                return;
            }
            e.stopPropagation();
            e.preventDefault();
            this.startDrag(e, shapeElement, shape);
        });

        // Touch events
        shapeElement.addEventListener('touchstart', (e) => {
            if (e.target.classList.contains('resize-handle')) return;
            if (e.target.classList.contains('shape-text')) {
                // Permitir edição de texto
                return;
            }
            e.stopPropagation();
            e.preventDefault();
            this.startDrag(e, shapeElement, shape, true);
        });

        // Texto editável
        const textArea = shapeElement.querySelector('.shape-text');
        if (textArea) {
            textArea.addEventListener('input', () => {
                shape.text = textArea.textContent;
                this.saveShapes(shapeElement.closest('.notes-container'));
            });
            textArea.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectShape(shape.id);
            });
            textArea.addEventListener('mousedown', (e) => {
                e.stopPropagation();
            });
            textArea.addEventListener('touchstart', (e) => {
                e.stopPropagation();
            });
        }
    }

    // Iniciar drag
    startDrag(e, shapeElement, shape, isTouch = false) {
        this.isDragging = true;
        const clientX = isTouch ? e.touches[0].clientX : e.clientX;
        const clientY = isTouch ? e.touches[0].clientY : e.clientY;
        
        const rect = shapeElement.getBoundingClientRect();
        const containerRect = shapeElement.closest('.notes-container').getBoundingClientRect();
        
        // Calcular offset do click dentro da forma
        this.dragStart = {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
        
        this.shapeStart = {
            x: shape.x,
            y: shape.y
        };
        
        // Trazer forma para frente durante drag
        const originalZ = shape.zIndex;
        shape.zIndex = this.nextZIndex++;
        shapeElement.style.zIndex = shape.zIndex;

        const moveHandler = (moveEvent) => {
            if (!this.isDragging) return;
            moveEvent.preventDefault();
            moveEvent.stopPropagation();
            
            const currentX = isTouch ? moveEvent.touches[0].clientX : moveEvent.clientX;
            const currentY = isTouch ? moveEvent.touches[0].clientY : moveEvent.clientY;
            
            const moveX = currentX - containerRect.left - this.dragStart.x;
            const moveY = currentY - containerRect.top - this.dragStart.y;
            
            // Limitar dentro do container
            const maxX = containerRect.width - shape.width;
            const maxY = containerRect.height - shape.height;
            
            shape.x = Math.max(0, Math.min(maxX, moveX));
            shape.y = Math.max(0, Math.min(maxY, moveY));
            
            shapeElement.style.left = shape.x + 'px';
            shapeElement.style.top = shape.y + 'px';
        };

        const endHandler = (endEvent) => {
            endEvent.preventDefault();
            this.isDragging = false;
            document.removeEventListener(isTouch ? 'touchmove' : 'mousemove', moveHandler);
            document.removeEventListener(isTouch ? 'touchend' : 'mouseup', endHandler);
            this.saveShapes(shapeElement.closest('.notes-container'));
        };

        document.addEventListener(isTouch ? 'touchmove' : 'mousemove', moveHandler, { passive: false });
        document.addEventListener(isTouch ? 'touchend' : 'mouseup', endHandler, { passive: false });
    }

    // Iniciar resize
    startResize(e, shapeElement, shape, position, isTouch = false) {
        this.isResizing = true;
        this.resizeHandle = position;
        
        const clientX = isTouch ? e.touches[0].clientX : e.clientX;
        const clientY = isTouch ? e.touches[0].clientY : e.clientY;
        
        const containerRect = shapeElement.closest('.notes-container').getBoundingClientRect();
        const startX = clientX - containerRect.left;
        const startY = clientY - containerRect.top;
        
        this.shapeStart = {
            x: shape.x,
            y: shape.y,
            width: shape.width,
            height: shape.height
        };

        const moveHandler = (moveEvent) => {
            if (!this.isResizing) return;
            moveEvent.preventDefault();
            moveEvent.stopPropagation();
            
            const moveX = (isTouch ? moveEvent.touches[0].clientX : moveEvent.clientX) - containerRect.left;
            const moveY = (isTouch ? moveEvent.touches[0].clientY : moveEvent.clientY) - containerRect.top;
            
            const deltaX = moveX - startX;
            const deltaY = moveY - startY;
            
            // Resize especial para linhas
            if (shape.type === 'line') {
                const containerWidth = containerRect.width;
                
                if (position === 'start') {
                    // Mover o início da linha
                    const newX = Math.max(0, this.shapeStart.x + deltaX);
                    const newWidth = this.shapeStart.width - (newX - this.shapeStart.x);
                    shape.x = newX;
                    shape.width = Math.max(20, Math.min(containerWidth - newX, newWidth));
                } else if (position === 'end') {
                    // Mover o fim da linha
                    const newWidth = Math.max(20, Math.min(containerWidth - this.shapeStart.x, this.shapeStart.width + deltaX));
                    shape.width = newWidth;
                }
                
                // Permitir mover verticalmente
                shape.y = Math.max(0, this.shapeStart.y + deltaY);
                
                shapeElement.style.left = shape.x + 'px';
                shapeElement.style.top = shape.y + 'px';
                shapeElement.style.width = shape.width + 'px';
                return;
            }
            
            // Calcular novo tamanho e posição baseado na posição do handle
            let newX = this.shapeStart.x;
            let newY = this.shapeStart.y;
            let newWidth = this.shapeStart.width;
            let newHeight = this.shapeStart.height;
            
            // Por padrão, deformação livre (sem manter proporção)
            // Manter proporção apenas se Shift estiver pressionado (apenas em desktop)
            const maintainAspect = !isTouch && moveEvent.shiftKey;
            const aspectRatio = this.shapeStart.width / this.shapeStart.height;

            switch(position) {
                case 'se': // Sudeste - canto inferior direito
                    newWidth = Math.max(20, this.shapeStart.width + deltaX);
                    newHeight = maintainAspect ? newWidth / aspectRatio : Math.max(20, this.shapeStart.height + deltaY);
                    break;
                case 'sw': // Sudoeste - canto inferior esquerdo
                    newWidth = Math.max(20, this.shapeStart.width - deltaX);
                    newHeight = maintainAspect ? newWidth / aspectRatio : Math.max(20, this.shapeStart.height + deltaY);
                    newX = this.shapeStart.x + (this.shapeStart.width - newWidth);
                    break;
                case 'ne': // Nordeste - canto superior direito
                    newWidth = Math.max(20, this.shapeStart.width + deltaX);
                    newHeight = maintainAspect ? newWidth / aspectRatio : Math.max(20, this.shapeStart.height - deltaY);
                    newY = this.shapeStart.y + (this.shapeStart.height - newHeight);
                    break;
                case 'nw': // Noroeste - canto superior esquerdo
                    newWidth = Math.max(20, this.shapeStart.width - deltaX);
                    newHeight = maintainAspect ? newWidth / aspectRatio : Math.max(20, this.shapeStart.height - deltaY);
                    newX = this.shapeStart.x + (this.shapeStart.width - newWidth);
                    newY = this.shapeStart.y + (this.shapeStart.height - newHeight);
                    break;
                case 'n': // Norte - lado superior
                    newHeight = Math.max(20, this.shapeStart.height - deltaY);
                    newY = this.shapeStart.y + (this.shapeStart.height - newHeight);
                    break;
                case 's': // Sul - lado inferior
                    newHeight = Math.max(20, this.shapeStart.height + deltaY);
                    break;
                case 'e': // Este - lado direito
                    newWidth = Math.max(20, this.shapeStart.width + deltaX);
                    break;
                case 'w': // Oeste - lado esquerdo
                    newWidth = Math.max(20, this.shapeStart.width - deltaX);
                    newX = this.shapeStart.x + (this.shapeStart.width - newWidth);
                    break;
            }

            // Limitar dentro do container
            const containerWidth = containerRect.width;
            const containerHeight = containerRect.height;
            
            // Garantir que a forma não saia do container
            if (newX + newWidth > containerWidth) {
                newWidth = containerWidth - newX;
            }
            if (newY + newHeight > containerHeight) {
                newHeight = containerHeight - newY;
            }
            
            shape.x = Math.max(0, newX);
            shape.y = Math.max(0, newY);
            shape.width = Math.max(20, newWidth);
            shape.height = Math.max(20, newHeight);
            
            shapeElement.style.left = shape.x + 'px';
            shapeElement.style.top = shape.y + 'px';
            shapeElement.style.width = shape.width + 'px';
            shapeElement.style.height = shape.height + 'px';
            
            // Atualizar SVG para refletir o novo tamanho
            this.updateShapeSVG(shapeElement, shape);
        };

        const endHandler = () => {
            this.isResizing = false;
            this.resizeHandle = null;
            document.removeEventListener(isTouch ? 'touchmove' : 'mousemove', moveHandler);
            document.removeEventListener(isTouch ? 'touchend' : 'mouseup', endHandler);
            this.saveShapes(shapeElement.closest('.notes-container'));
        };

        document.addEventListener(isTouch ? 'touchmove' : 'mousemove', moveHandler, { passive: false });
        document.addEventListener(isTouch ? 'touchend' : 'mouseup', endHandler, { passive: false });
    }

    // Selecionar forma
    selectShape(shapeId) {
        // Desselecionar anterior
        if (this.selectedShape && this.selectedShape !== shapeId) {
            const prevElement = document.getElementById(this.selectedShape);
            if (prevElement) {
                prevElement.classList.remove('selected');
                prevElement.querySelectorAll('.resize-handle').forEach(h => h.style.display = 'none');
            }
        }

        this.selectedShape = shapeId;
        const shape = this.shapes.get(shapeId);
        if (!shape) return;

        const shapeElement = document.getElementById(shapeId);
        if (shapeElement) {
            // Trazer forma selecionada para frente
            shape.zIndex = this.nextZIndex++;
            shapeElement.style.zIndex = shape.zIndex;
            
            shapeElement.classList.add('selected');
            if (shape.type === 'line') {
                this.updateLineHandles(shapeElement);
            } else {
                this.updateResizeHandles(shapeElement);
            }
            this.showPropertiesPanel(shape);
        }
    }

    // Desselecionar forma
    deselectShape() {
        if (this.selectedShape) {
            const shapeElement = document.getElementById(this.selectedShape);
            if (shapeElement) {
                shapeElement.classList.remove('selected');
                shapeElement.querySelectorAll('.resize-handle').forEach(h => h.style.display = 'none');
            }
        }
        this.selectedShape = null;
        this.hidePropertiesPanel();
    }

    // Atualizar propriedades da forma
    updateShapeProperty(property, value) {
        if (!this.selectedShape) return;
        
        const shape = this.shapes.get(this.selectedShape);
        if (!shape) return;

        shape[property] = value;
        
        if (property === 'zIndex') {
            shape.zIndex = value;
        }
        
        this.renderShape(shape, document.getElementById(this.selectedShape).closest('.notes-container'));
        this.saveShapes(document.getElementById(this.selectedShape).closest('.notes-container'));
    }

    // Trazer para frente
    bringToFront() {
        if (!this.selectedShape) return;
        const shape = this.shapes.get(this.selectedShape);
        if (shape) {
            shape.zIndex = this.nextZIndex++;
            this.updateShapeProperty('zIndex', shape.zIndex);
        }
    }

    // Enviar para trás
    sendToBack() {
        if (!this.selectedShape) return;
        const shape = this.shapes.get(this.selectedShape);
        if (shape) {
            shape.zIndex = 0;
            this.shapes.forEach(s => {
                if (s.id !== shape.id && s.zIndex >= shape.zIndex) {
                    s.zIndex++;
                }
            });
            shape.zIndex = 1;
            this.nextZIndex = Math.max(...Array.from(this.shapes.values()).map(s => s.zIndex)) + 1;
            this.updateShapeProperty('zIndex', shape.zIndex);
        }
    }

    // Mostrar painel de propriedades
    showPropertiesPanel(shape) {
        let panel = document.getElementById('shapePropertiesPanel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'shapePropertiesPanel';
            panel.className = 'shape-properties-panel';
            document.body.appendChild(panel);
        }

        panel.innerHTML = `
            <h4>Propriedades da Forma</h4>
            <label>Cor da Linha: <input type="color" id="propStrokeColor" value="${shape.strokeColor}"></label>
            <label>Cor de Preenchimento: <input type="color" id="propFillColor" value="${shape.fillColor}"></label>
            <label>Grossura: <input type="range" id="propStrokeWidth" min="0.1" max="10" step="0.1" value="${shape.strokeWidth}"> <span id="strokeWidthDisplay">${shape.strokeWidth}px</span></label>
            <div class="panel-buttons">
                <button onclick="shapeManager.bringToFront()">Trazer para Frente</button>
                <button onclick="shapeManager.sendToBack()">Enviar para Trás</button>
                <button onclick="shapeManager.deleteShape()">Eliminar</button>
            </div>
        `;

        panel.style.display = 'block';

        // Event listeners
        document.getElementById('propStrokeColor').addEventListener('input', (e) => {
            this.updateShapeProperty('strokeColor', e.target.value);
        });
        document.getElementById('propFillColor').addEventListener('input', (e) => {
            this.updateShapeProperty('fillColor', e.target.value);
        });
        document.getElementById('propStrokeWidth').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('strokeWidthDisplay').textContent = value.toFixed(1) + 'px';
            this.updateShapeProperty('strokeWidth', value);
        });
    }

    // Esconder painel de propriedades
    hidePropertiesPanel() {
        const panel = document.getElementById('shapePropertiesPanel');
        if (panel) {
            panel.style.display = 'none';
        }
    }

    // Eliminar forma
    deleteShape() {
        if (!this.selectedShape) return;
        
        const shapeElement = document.getElementById(this.selectedShape);
        const container = shapeElement ? shapeElement.closest('.notes-container') : null;
        
        shapeElement?.remove();
        this.shapes.delete(this.selectedShape);
        this.selectedShape = null;
        this.hidePropertiesPanel();
        
        if (container) {
            this.saveShapes(container);
        }
    }

    // Guardar formas
    saveShapes(container) {
        if (!container) return;
        
        const pageId = container.closest('.page').id;
        if (!pageId) return;

        const shapesData = Array.from(this.shapes.values());
        localStorage.setItem(`shapes_${pageId}`, JSON.stringify(shapesData));
    }

    // Carregar formas
    loadShapes(container) {
        if (!container) return;
        
        const pageId = container.closest('.page').id;
        if (!pageId) return;

        const saved = localStorage.getItem(`shapes_${pageId}`);
        if (!saved) return;

        try {
            const shapesData = JSON.parse(saved);
            this.shapes.clear();
            
            shapesData.forEach(shapeData => {
                this.shapes.set(shapeData.id, shapeData);
                this.renderShape(shapeData, container);
            });

            // Atualizar nextZIndex
            if (shapesData.length > 0) {
                this.nextZIndex = Math.max(...shapesData.map(s => s.zIndex)) + 1;
            }
        } catch (e) {
            console.error('Erro ao carregar formas:', e);
        }
    }

    // Limpar formas da página
    clearShapes(container) {
        if (!container) return;
        
        container.querySelectorAll('.editable-shape').forEach(shape => shape.remove());
        this.shapes.clear();
        this.selectedShape = null;
        this.hidePropertiesPanel();
    }
}

// Instância global
const shapeManager = new ShapeManager();

// Inicializar handles de resize
document.addEventListener('DOMContentLoaded', () => {
    // Delegar eventos de resize handles
    document.addEventListener('mousedown', (e) => {
        if (e.target.classList.contains('resize-handle')) {
            e.stopPropagation();
            const shapeElement = e.target.closest('.editable-shape');
            if (shapeElement) {
                const shapeId = shapeElement.dataset.shapeId;
                const shape = shapeManager.shapes.get(shapeId);
                if (shape) {
                    shapeManager.startResize(e, shapeElement, shape, e.target.dataset.position, false);
                }
            }
        }
    });

    document.addEventListener('touchstart', (e) => {
        if (e.target.classList.contains('resize-handle')) {
            e.stopPropagation();
            const shapeElement = e.target.closest('.editable-shape');
            if (shapeElement) {
                const shapeId = shapeElement.dataset.shapeId;
                const shape = shapeManager.shapes.get(shapeId);
                if (shape) {
                    shapeManager.startResize(e, shapeElement, shape, e.target.dataset.position, true);
                }
            }
        }
    });

    // Click fora para desselecionar
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.editable-shape') && !e.target.closest('.shape-properties-panel')) {
            shapeManager.deselectShape();
        }
    });
});

