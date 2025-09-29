// AgendaSegura - JavaScript Moderno

document.addEventListener('DOMContentLoaded', function() {
    // Inicializar componentes modernos
    initModernComponents();
    initAnimations();
    initInteractiveElements();
});

// Inicializar componentes modernos
function initModernComponents() {
    // Auto-hide alerts com animação
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            if (alert.classList.contains('show')) {
                alert.style.transition = 'all 0.3s ease';
                alert.style.opacity = '0';
                alert.style.transform = 'translateY(-10px)';
                setTimeout(() => {
                    alert.remove();
                }, 300);
            }
        }, 5000);
    });

    // Adicionar efeito de loading aos botões
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            if (this.type === 'submit' || this.href) {
                this.classList.add('loading');
                const originalText = this.innerHTML;
                this.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Carregando...';
                
                // Restaurar texto original após 3 segundos (fallback)
                setTimeout(() => {
                    this.classList.remove('loading');
                    this.innerHTML = originalText;
                }, 3000);
            }
        });
    });

    // Efeito de hover nos cards
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

// Inicializar animações
function initAnimations() {
    // Intersection Observer para animações de entrada
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observar elementos com animação
    const animatedElements = document.querySelectorAll('.fade-in-up');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// Inicializar elementos interativos
function initInteractiveElements() {
    // Tooltips modernos
    const tooltips = document.querySelectorAll('[title]');
    tooltips.forEach(element => {
        element.addEventListener('mouseenter', showTooltip);
        element.addEventListener('mouseleave', hideTooltip);
    });

    // Confirmação de exclusão com modal moderno
    const deleteButtons = document.querySelectorAll('[onclick*="confirmarExclusao"]');
    deleteButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const id = this.getAttribute('onclick').match(/\d+/)[0];
            const name = this.getAttribute('onclick').match(/'([^']+)'/)[1];
            showModernConfirmDialog(id, name);
        });
    });

    // Auto-focus em campos de formulário
    const firstInput = document.querySelector('input[type="text"], input[type="email"], input[type="password"]');
    if (firstInput) {
        firstInput.focus();
    }

    // Validação em tempo real
    const inputs = document.querySelectorAll('input[required]');
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearValidation);
    });
}

// Mostrar tooltip moderno
function showTooltip(e) {
    const element = e.target;
    const title = element.getAttribute('title');
    
    if (!title) return;
    
    element.removeAttribute('title');
    
    const tooltip = document.createElement('div');
    tooltip.className = 'modern-tooltip';
    tooltip.textContent = title;
    tooltip.style.cssText = `
        position: absolute;
        background: var(--gray-800);
        color: white;
        padding: 0.5rem 0.75rem;
        border-radius: var(--border-radius);
        font-size: 0.875rem;
        z-index: 1000;
        pointer-events: none;
        opacity: 0;
        transform: translateY(5px);
        transition: all 0.2s ease;
        box-shadow: var(--shadow-lg);
    `;
    
    document.body.appendChild(tooltip);
    
    const rect = element.getBoundingClientRect();
    tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
    tooltip.style.top = rect.top - tooltip.offsetHeight - 8 + 'px';
    
    setTimeout(() => {
        tooltip.style.opacity = '1';
        tooltip.style.transform = 'translateY(0)';
    }, 10);
    
    element._tooltip = tooltip;
}

// Esconder tooltip
function hideTooltip(e) {
    const element = e.target;
    const tooltip = element._tooltip;
    
    if (tooltip) {
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(5px)';
        setTimeout(() => {
            tooltip.remove();
        }, 200);
        delete element._tooltip;
    }
}

// Mostrar diálogo de confirmação moderno
function showModernConfirmDialog(id, name) {
    const overlay = document.createElement('div');
    overlay.className = 'modern-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    
    const dialog = document.createElement('div');
    dialog.className = 'modern-dialog';
    dialog.style.cssText = `
        background: white;
        border-radius: var(--border-radius-lg);
        padding: 2rem;
        max-width: 400px;
        width: 90%;
        box-shadow: var(--shadow-xl);
        transform: scale(0.9);
        transition: transform 0.3s ease;
    `;
    
    dialog.innerHTML = `
        <div class="text-center mb-4">
            <i class="fas fa-exclamation-triangle text-warning" style="font-size: 3rem;"></i>
        </div>
        <h4 class="text-center mb-3">Confirmar Exclusão</h4>
        <p class="text-center text-muted mb-4">
            Tem certeza que deseja excluir <strong>${name}</strong>?
        </p>
        <div class="alert alert-warning">
            <i class="fas fa-info-circle"></i>
            <strong>Atenção:</strong> Esta ação não pode ser desfeita.
        </div>
        <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-secondary" onclick="closeModernDialog()">
                Cancelar
            </button>
            <button class="btn btn-danger" onclick="confirmDelete(${id})">
                <i class="fas fa-trash me-2"></i>
                Excluir
            </button>
        </div>
    `;
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    setTimeout(() => {
        overlay.style.opacity = '1';
        dialog.style.transform = 'scale(1)';
    }, 10);
    
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            closeModernDialog();
        }
    });
}

// Fechar diálogo moderno
function closeModernDialog() {
    const overlay = document.querySelector('.modern-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        const dialog = overlay.querySelector('.modern-dialog');
        dialog.style.transform = 'scale(0.9)';
        setTimeout(() => {
            overlay.remove();
        }, 300);
    }
}

// Confirmar exclusão
function confirmDelete(id) {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `/clients/delete/${id}`;
    document.body.appendChild(form);
    form.submit();
}

// Validar campo
function validateField(e) {
    const field = e.target;
    const value = field.value.trim();
    
    if (!value && field.hasAttribute('required')) {
        field.classList.add('is-invalid');
        showFieldError(field, 'Este campo é obrigatório');
    } else {
        field.classList.remove('is-invalid');
        hideFieldError(field);
    }
}

// Limpar validação
function clearValidation(e) {
    const field = e.target;
    field.classList.remove('is-invalid');
    hideFieldError(field);
}

// Mostrar erro do campo
function showFieldError(field, message) {
    hideFieldError(field);
    
    const error = document.createElement('div');
    error.className = 'field-error';
    error.textContent = message;
    error.style.cssText = `
        color: var(--danger-color);
        font-size: 0.875rem;
        margin-top: 0.25rem;
    `;
    
    field.parentNode.appendChild(error);
}

// Esconder erro do campo
function hideFieldError(field) {
    const error = field.parentNode.querySelector('.field-error');
    if (error) {
        error.remove();
    }
}

// Utilitários
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} modern-notification`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'}"></i>
        ${message}
    `;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1001;
        min-width: 300px;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 5000);
}

// Adicionar efeito de digitação em campos de busca
function initSearchEffects() {
    const searchInputs = document.querySelectorAll('input[type="search"], input[placeholder*="buscar"]');
    searchInputs.forEach(input => {
        input.addEventListener('input', function() {
            if (this.value.length > 0) {
                this.style.background = 'linear-gradient(90deg, #f8f9fa 0%, #e9ecef 100%)';
            } else {
                this.style.background = '';
            }
        });
    });
}

// Inicializar efeitos de busca
initSearchEffects();



