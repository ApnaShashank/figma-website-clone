document.addEventListener('DOMContentLoaded', () => {
    const pill = document.querySelector('.nav-pill-backdrop');
    const links = document.querySelectorAll('.nav-link-item');
    const container = document.querySelector('.nav-center-pill');

    if (!pill || !links.length || !container) return;

    function movePillTo(element) {
        if (!element) return;
        
        // Calculate position relative to container
        const containerRect = container.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        
        const left = elementRect.left - containerRect.left;
        const width = elementRect.width;

        pill.style.width = `${width}px`;
        pill.style.transform = `translateX(${left}px)`;
        pill.style.opacity = '1';
    }

    links.forEach(link => {
        link.addEventListener('mouseenter', (e) => {
            movePillTo(e.target);
        });
    });

    container.addEventListener('mouseleave', () => {
        pill.style.opacity = '0';
    });
});
