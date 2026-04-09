
document.addEventListener('DOMContentLoaded', () => {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const supportersGrid = document.getElementById('supportersGrid');
    
    if (!supportersGrid) return;
    
    const cards = supportersGrid.querySelectorAll('.supporter-card');
    const images = supportersGrid.querySelectorAll('.supporter-avatar img');
    
    
    images.forEach(img => {
        img.addEventListener('dragstart', (e) => e.preventDefault());
        img.setAttribute('draggable', 'false');
    });
    
    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => e.preventDefault());
        card.setAttribute('draggable', 'false');
    });
    
    
    let isDragging = false;
    let startX = 0;
    let scrollStart = 0;
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let momentumRaf = null;
    
    
    function momentumScroll() {
        if (Math.abs(velocity) > 0.05) {
            supportersGrid.scrollLeft -= velocity;
            velocity *= 0.97;
            momentumRaf = requestAnimationFrame(momentumScroll);
        } else {
            velocity = 0;
            momentumRaf = null;
        }
    }
    
    
    supportersGrid.addEventListener('mousedown', (e) => {
        if (e.target.closest('button') || e.target.closest('a')) return;
        
        isDragging = true;
        supportersGrid.style.cursor = 'grabbing';
        supportersGrid.style.userSelect = 'none';
        supportersGrid.style.scrollBehavior = 'auto';
        
        startX = e.pageX;
        scrollStart = supportersGrid.scrollLeft;
        lastX = e.pageX;
        lastTime = performance.now();
        velocity = 0;
        
        if (momentumRaf) {
            cancelAnimationFrame(momentumRaf);
            momentumRaf = null;
        }
        
        e.preventDefault();
    });
    
    supportersGrid.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        
        e.preventDefault();
        
        const now = performance.now();
        const timeDelta = now - lastTime;
        
        
        if (timeDelta > 0) {
            const deltaX = e.pageX - lastX;
            velocity = (velocity * 0.85) + ((deltaX / timeDelta) * 16 * 0.15);
        }
        
        
        supportersGrid.scrollLeft = scrollStart - (e.pageX - startX);
        
        lastX = e.pageX;
        lastTime = now;
    });
    
    supportersGrid.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            supportersGrid.style.cursor = 'grab';
            supportersGrid.style.userSelect = '';
            
            if (Math.abs(velocity) > 0.5) {
                momentumScroll();
            }
        }
    });
    
    supportersGrid.addEventListener('mouseleave', () => {
        if (isDragging) {
            isDragging = false;
            supportersGrid.style.cursor = 'grab';
            supportersGrid.style.userSelect = '';
            
            if (Math.abs(velocity) > 0.5) {
                momentumScroll();
            }
        }
    });
    
    
    let touchStartX = 0;
    let touchStartY = 0;
    let touchScrollStart = 0;
    let touchLastX = 0;
    let touchLastTime = 0;
    let touchVelocity = 0;
    
    supportersGrid.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].pageX;
        touchStartY = e.touches[0].pageY;
        touchScrollStart = supportersGrid.scrollLeft;
        touchLastX = touchStartX;
        touchLastTime = performance.now();
        touchVelocity = 0;
        supportersGrid.style.scrollBehavior = 'auto';
    }, { passive: true });
    
    supportersGrid.addEventListener('touchmove', (e) => {
        if (!touchStartX) return;
        
        const touchX = e.touches[0].pageX;
        const touchY = e.touches[0].pageY;
        const now = performance.now();
        const diffX = touchStartX - touchX;
        const diffY = touchStartY - touchY;
        
        if (Math.abs(diffX) > Math.abs(diffY)) {
            e.preventDefault();
            
            
            if (now - touchLastTime > 0) {
                const deltaX = touchX - touchLastX;
                touchVelocity = (touchVelocity * 0.85) + ((deltaX / (now - touchLastTime)) * 16 * 0.15);
            }
            
            
            supportersGrid.scrollLeft = touchScrollStart + diffX;
            touchLastX = touchX;
            touchLastTime = now;
        }
    }, { passive: false });
    
    supportersGrid.addEventListener('touchend', () => {
        if (touchStartX) {
            if (Math.abs(touchVelocity) > 0.5) {
                velocity = touchVelocity;
                momentumScroll();
            }
            
            touchStartX = 0;
            touchVelocity = 0;
        }
    });
    
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            const cardWidth = cards[0]?.offsetWidth || 240;
            supportersGrid.scrollBy({ left: -(cardWidth + 40) * 5, behavior: 'smooth' });
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const cardWidth = cards[0]?.offsetWidth || 240;
            supportersGrid.scrollBy({ left: (cardWidth + 40) * 5, behavior: 'smooth' });
        });
    }
    
    
    function updateButtons() {
        if (!prevBtn || !nextBtn) return;
        const maxScroll = supportersGrid.scrollWidth - supportersGrid.clientWidth;
        prevBtn.style.display = supportersGrid.scrollLeft > 10 ? 'flex' : 'none';
        nextBtn.style.display = supportersGrid.scrollLeft < maxScroll - 10 ? 'flex' : 'none';
    }
    
    supportersGrid.addEventListener('scroll', updateButtons, { passive: true });
    updateButtons();
    
    window.addEventListener('resize', () => {
        setTimeout(updateButtons, 250);
    });
    
    
    supportersGrid.addEventListener('selectstart', (e) => {
        if (isDragging || touchStartX) e.preventDefault();
    });
});
