const style = document.createElement('style');
style.textContent = `
    /* Darken main backgrounds */
    [data-purpose="sidebar"], 
    [data-purpose="course-workspace"],
    [data-module-id="course-dashboard"],
    .course-content--container,
    .tabs-container {
        background-color: #1c1d1f !important;
        color: #d1d7dc !important;
    }

    /* Safely target text without breaking SVGs or loading spinners */
    [data-purpose="sidebar"] span,
    [data-purpose="sidebar"] div,
    [data-purpose="sidebar"] p,
    [data-purpose="sidebar"] a,
    [data-purpose="course-workspace"] span,
    [data-purpose="course-workspace"] div,
    [data-purpose="course-workspace"] p,
    [data-purpose="course-workspace"] a {
        color: #d1d7dc !important;
    }

    /* Brighter headings */
    [data-purpose="sidebar"] h2,
    [data-purpose="course-workspace"] h1,
    [data-purpose="course-workspace"] h2,
    [data-purpose="course-workspace"] h3 {
        color: #f7f9fa !important;
    }

    /* Fix the active tab background (Overview, Q&A, etc.) */
    .ud-tab-nav-button.ud-tab-nav-button-active,
    [aria-selected="true"] {
        color: #f7f9fa !important;
        background-color: transparent !important; 
    }

    /* Active sidebar item */
    [data-purpose="sidebar"] .item-is-active,
    [data-purpose="sidebar"] li.active,
    .ud-accordion-panel-content {
        background-color: #2d2f31 !important;
    }
`;
document.head.appendChild(style);
