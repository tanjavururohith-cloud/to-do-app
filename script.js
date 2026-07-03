/**
 * =====================================================
 * TASKIFY — script.js
 * Premium To-Do App — Full JavaScript Engine
 *
 * Sections:
 *  1.  Constants & Config
 *  2.  State Management
 *  3.  LocalStorage Helpers
 *  4.  Utility Functions
 *  5.  Loading Screen
 *  6.  Toast Notifications
 *  7.  Confirm Dialog
 *  8.  Task CRUD (Create, Read, Update, Delete)
 *  9.  Task Rendering
 * 10.  Drag-and-Drop
 * 11.  Filtering, Searching & Sorting
 * 12.  Categories
 * 13.  Stats & Progress
 * 14.  Theme (Dark Mode + Color)
 * 15.  Calendar View
 * 16.  Import / Export
 * 17.  Voice Input
 * 18.  Keyboard Shortcuts
 * 19.  Motivational Quotes
 * 20.  Reminder Notifications
 * 21.  Sidebar / Responsive
 * 22.  Event Listeners (Bootstrap)
 * 23.  Init
 * =====================================================
 */

'use strict';

/* ─── 1. CONSTANTS & CONFIG ─── */

const STORAGE_KEYS = {
  tasks:      'taskify_tasks',
  categories: 'taskify_categories',
  theme:      'taskify_theme',
  accentColor:'taskify_accent',
  filter:     'taskify_filter',
  sort:       'taskify_sort',
};

const PRIORITIES = { high: 3, medium: 2, low: 1 };

const PRIORITY_LABELS = {
  high:   { label: 'High',   icon: '🔴', badge: 'badge-priority-high' },
  medium: { label: 'Medium', icon: '🟡', badge: 'badge-priority-medium' },
  low:    { label: 'Low',    icon: '🟢', badge: 'badge-priority-low' },
};

const THEME_PRESETS = [
  { name: 'Violet',  color: '#6C63FF' },
  { name: 'Rose',    color: '#FF6B9D' },
  { name: 'Teal',    color: '#0F9D9F' },
  { name: 'Orange',  color: '#FF8C42' },
  { name: 'Indigo',  color: '#3B5BDB' },
  { name: 'Emerald', color: '#2ECC71' },
  { name: 'Ruby',    color: '#E63946' },
  { name: 'Amber',   color: '#F4A261' },
  { name: 'Sky',     color: '#0EA5E9' },
  { name: 'Purple',  color: '#9B5DE5' },
];

const MOTIVATIONAL_QUOTES = [
  '"The secret of getting ahead is getting started." – Mark Twain',
  '"It always seems impossible until it\'s done." – Nelson Mandela',
  '"Done is better than perfect." – Sheryl Sandberg',
  '"Focus on being productive instead of busy." – Tim Ferriss',
  '"You don\'t have to be great to start, but you have to start to be great." – Zig Ziglar',
  '"One task at a time, one day at a time." – Unknown',
  '"Small steps every day lead to big results." – Unknown',
  '"The key is not to prioritize what\'s on your schedule, but to schedule your priorities." – Stephen Covey',
  '"Productivity is never an accident. It is always the result of a commitment to excellence." – Paul J. Meyer',
  '"Either you run the day, or the day runs you." – Jim Rohn',
];

const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ─── 2. STATE MANAGEMENT ─── */

const state = {
  tasks:         [],
  categories:    ['General', 'Work', 'Personal', 'Shopping', 'Health'],
  filter:        'all',
  categoryFilter:'all',
  sort:          'created',
  searchQuery:   '',
  isDark:        false,
  accentColor:   '#6C63FF',
  dragSrcIndex:  null,
  calendarDate:  new Date(),
  pendingDeleteId: null,
};

/* ─── 3. LOCALSTORAGE HELPERS ─── */

/**
 * Save a value to localStorage as JSON.
 */
const lsSave = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.warn('LocalStorage error:', e); }
};

/**
 * Load and parse a JSON value from localStorage.
 */
const lsLoad = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
};

const saveTasks      = () => lsSave(STORAGE_KEYS.tasks, state.tasks);
const saveCategories = () => lsSave(STORAGE_KEYS.categories, state.categories);

/* ─── 4. UTILITY FUNCTIONS ─── */

/**
 * Generate a unique task ID using timestamp + random suffix.
 */
const generateId = () => `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/**
 * Sanitize user input to prevent XSS when using textContent is not an option.
 */
const sanitize = (str) => {
  const el = document.createElement('div');
  el.textContent = str;
  return el.innerHTML;
};

/**
 * Format a Date object as YYYY-MM-DD string.
 */
const formatDate = (date) => date.toISOString().split('T')[0];

/**
 * Calculate the remaining days from today to a due date string (YYYY-MM-DD).
 * Returns null if no due date provided.
 */
const getDaysLeft = (dueDateStr) => {
  if (!dueDateStr) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const due   = new Date(dueDateStr + 'T00:00:00');
  const diff  = Math.round((due - today) / 86400000);
  return diff;
};

/**
 * Return a human-readable due label and CSS class based on days left.
 */
const getDueLabel = (dueDateStr) => {
  const days = getDaysLeft(dueDateStr);
  if (days === null) return null;
  if (days < 0)  return { text: `${Math.abs(days)}d overdue`, cls: 'overdue' };
  if (days === 0) return { text: 'Today',                      cls: 'today' };
  if (days === 1) return { text: 'Tomorrow',                   cls: 'soon' };
  if (days <= 3)  return { text: `${days}d left`,              cls: 'soon' };
  return { text: `${days}d left`, cls: '' };
};

/**
 * Debounce: delays fn execution until after `delay` ms of inactivity.
 */
const debounce = (fn, delay = 250) => {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
};

/**
 * Escape regex special characters in a string.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ─── 5. LOADING SCREEN ─── */

/**
 * Animates the loading bar then fades out the loading screen.
 */
const initLoadingScreen = () => {
  const screen   = document.getElementById('loading-screen');
  const bar      = document.getElementById('loader-bar');
  const quoteEl  = document.getElementById('loader-quote');

  // Show a random quote during loading
  quoteEl.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];

  let progress = 0;
  const interval = setInterval(() => {
    progress += Math.random() * 18 + 5;
    if (progress >= 100) {
      progress = 100;
      clearInterval(interval);
      setTimeout(() => {
        screen.classList.add('fade-out');
        document.getElementById('app').classList.remove('hidden');
        // Focus the task input after loading
        document.getElementById('task-input').focus();
      }, 300);
    }
    bar.style.width = `${Math.min(progress, 100)}%`;
  }, 120);
};

/* ─── 6. TOAST NOTIFICATIONS ─── */

const toastContainer = document.getElementById('toast-container');

/**
 * Show a toast notification.
 * @param {string} message - Display message
 * @param {'info'|'success'|'error'|'warning'} type
 * @param {number} duration - Auto-dismiss in ms
 */
const showToast = (message, type = 'info', duration = 3000) => {
  const ICONS = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${ICONS[type] || 'ℹ️'}</span><span>${sanitize(message)}</span>`;
  toastContainer.appendChild(toast);

  const dismiss = () => {
    toast.classList.add('toast-out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };

  setTimeout(dismiss, duration);
};

/* ─── 7. CONFIRM DIALOG ─── */

const confirmOverlay   = document.getElementById('confirm-overlay');
const confirmOkBtn     = document.getElementById('confirm-ok-btn');
const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
const confirmMessage   = document.getElementById('confirm-message');

let confirmCallback = null;

/**
 * Show a confirmation dialog and call the callback on confirm.
 */
const showConfirm = (message, onConfirm) => {
  confirmMessage.textContent = message;
  confirmCallback = onConfirm;
  confirmOverlay.classList.remove('hidden');
};

confirmOkBtn.addEventListener('click', () => {
  confirmOverlay.classList.add('hidden');
  if (typeof confirmCallback === 'function') confirmCallback();
  confirmCallback = null;
});

confirmCancelBtn.addEventListener('click', () => {
  confirmOverlay.classList.add('hidden');
  confirmCallback = null;
});

// Close on overlay backdrop click
confirmOverlay.addEventListener('click', (e) => {
  if (e.target === confirmOverlay) {
    confirmOverlay.classList.add('hidden');
    confirmCallback = null;
  }
});

/* ─── 8. TASK CRUD ─── */

/**
 * Create a new task object from the form inputs.
 */
const createTask = (text, category, priority, dueDate) => ({
  id:        generateId(),
  text:      text.trim(),
  completed: false,
  category:  category || 'General',
  priority:  priority || 'medium',
  dueDate:   dueDate || '',
  createdAt: Date.now(),
  order:     state.tasks.length,
});

/**
 * Add a task to state, save, and re-render.
 */
const addTask = (text, category, priority, dueDate) => {
  if (!text.trim()) return;
  const task = createTask(text, category, priority, dueDate);
  state.tasks.unshift(task);
  saveTasks();
  renderTasks();
  updateStats();
  showToast('Task added!', 'success');
  scheduleReminder(task);
};

/**
 * Toggle a task's completed status.
 */
const toggleTask = (id) => {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderTasks();
  updateStats();
  showToast(task.completed ? 'Task completed! 🎉' : 'Task marked active.', 'info');
};

/**
 * Update a task's text in state.
 */
const updateTaskText = (id, newText) => {
  const task = state.tasks.find(t => t.id === id);
  if (!task || !newText.trim()) return;
  task.text = newText.trim();
  saveTasks();
  updateStats();
  showToast('Task updated!', 'success');
};

/**
 * Delete a task by ID with confirmation.
 */
const deleteTask = (id) => {
  showConfirm('Are you sure you want to delete this task?', () => {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    updateStats();
    showToast('Task deleted.', 'error');
  });
};

/**
 * Clear all completed tasks.
 */
const clearCompleted = () => {
  const count = state.tasks.filter(t => t.completed).length;
  if (count === 0) { showToast('No completed tasks to clear.', 'warning'); return; }
  showConfirm(`Clear ${count} completed task${count > 1 ? 's' : ''}?`, () => {
    state.tasks = state.tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    updateStats();
    showToast(`${count} task${count > 1 ? 's' : ''} cleared.`, 'success');
  });
};

/* ─── 9. TASK RENDERING ─── */

const taskList  = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const emptyTitle = document.getElementById('empty-title');
const emptySub   = document.getElementById('empty-sub');

/**
 * Get the filtered, searched, and sorted list of tasks to display.
 */
const getVisibleTasks = () => {
  let tasks = [...state.tasks];

  // Filter by status
  if (state.filter === 'active')    tasks = tasks.filter(t => !t.completed);
  if (state.filter === 'completed') tasks = tasks.filter(t =>  t.completed);

  // Filter by category
  if (state.categoryFilter !== 'all') tasks = tasks.filter(t => t.category === state.categoryFilter);

  // Search
  if (state.searchQuery) {
    const re = new RegExp(escapeRegex(state.searchQuery), 'i');
    tasks = tasks.filter(t => re.test(t.text) || re.test(t.category));
  }

  // Sort
  switch (state.sort) {
    case 'priority':
      tasks.sort((a, b) => PRIORITIES[b.priority] - PRIORITIES[a.priority]);
      break;
    case 'due':
      tasks.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      break;
    case 'alpha':
      tasks.sort((a, b) => a.text.localeCompare(b.text));
      break;
    case 'created':
    default:
      tasks.sort((a, b) => b.createdAt - a.createdAt);
      break;
  }

  return tasks;
};

/**
 * Build and return a task card DOM element.
 */
const buildTaskCard = (task) => {
  const li = document.createElement('li');
  li.className = `task-card${task.completed ? ' completed' : ''}`;
  li.dataset.id       = task.id;
  li.dataset.priority = task.priority;
  li.draggable        = true;

  // Checkbox
  const checkbox = document.createElement('button');
  checkbox.className = `task-checkbox${task.completed ? ' checked' : ''}`;
  checkbox.setAttribute('aria-label', task.completed ? 'Mark as incomplete' : 'Mark as complete');
  checkbox.setAttribute('role', 'checkbox');
  checkbox.setAttribute('aria-checked', task.completed);
  checkbox.addEventListener('click', () => toggleTask(task.id));

  // Body
  const body = document.createElement('div');
  body.className = 'task-body';

  // Task text (editable)
  const textEl = document.createElement('div');
  textEl.className = 'task-text';
  textEl.textContent = task.text;
  textEl.setAttribute('data-id', task.id);

  // Meta badges
  const meta = document.createElement('div');
  meta.className = 'task-meta';

  // Priority badge
  const pInfo = PRIORITY_LABELS[task.priority];
  const pBadge = document.createElement('span');
  pBadge.className = `task-badge ${pInfo.badge}`;
  pBadge.textContent = `${pInfo.icon} ${pInfo.label}`;
  meta.appendChild(pBadge);

  // Category badge
  if (task.category) {
    const catBadge = document.createElement('span');
    catBadge.className = 'task-badge badge-category';
    catBadge.textContent = `📁 ${task.category}`;
    meta.appendChild(catBadge);
  }

  // Due date badge
  if (task.dueDate) {
    const due = getDueLabel(task.dueDate);
    if (due) {
      const dueBadge = document.createElement('span');
      dueBadge.className = `task-badge badge-due ${due.cls}`;
      dueBadge.textContent = `📅 ${due.text}`;
      meta.appendChild(dueBadge);
    }
  }

  body.appendChild(textEl);
  body.appendChild(meta);

  // Drag handle
  const handle = document.createElement('span');
  handle.className = 'drag-handle';
  handle.textContent = '⠿';
  handle.setAttribute('aria-hidden', 'true');
  handle.title = 'Drag to reorder';

  // Actions
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  // Edit button
  const editBtn = document.createElement('button');
  editBtn.className = 'task-action-btn edit';
  editBtn.title = 'Edit task';
  editBtn.setAttribute('aria-label', 'Edit task');
  editBtn.textContent = '✏️';
  editBtn.addEventListener('click', () => startEditTask(task.id, textEl));

  // Delete button
  const delBtn = document.createElement('button');
  delBtn.className = 'task-action-btn del';
  delBtn.title = 'Delete task';
  delBtn.setAttribute('aria-label', 'Delete task');
  delBtn.textContent = '🗑️';
  delBtn.addEventListener('click', () => deleteTask(task.id));

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  li.appendChild(checkbox);
  li.appendChild(body);
  li.appendChild(handle);
  li.appendChild(actions);

  // Drag-and-drop listeners
  attachDragListeners(li, task.id);

  return li;
};

/**
 * Begin inline editing of a task's text.
 * @param {string} id - Task ID
 * @param {HTMLElement} textEl - The task text element
 */
const startEditTask = (id, textEl) => {
  const task = state.tasks.find(t => t.id === id);
  if (!task || task.completed) return;

  textEl.contentEditable = 'true';
  textEl.focus();

  // Place cursor at end
  const range = document.createRange();
  range.selectNodeContents(textEl);
  range.collapse(false);
  window.getSelection().removeAllRanges();
  window.getSelection().addRange(range);

  const save = () => {
    const newText = textEl.textContent.trim();
    textEl.contentEditable = 'false';
    if (newText && newText !== task.text) {
      updateTaskText(id, newText);
    } else {
      textEl.textContent = task.text; // Restore original on empty
    }
  };

  textEl.addEventListener('blur', save, { once: true });

  textEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); textEl.blur(); }
    if (e.key === 'Escape') { textEl.textContent = task.text; textEl.contentEditable = 'false'; textEl.blur(); }
  });
};

/**
 * Main render function – clears the list and builds all visible task cards.
 */
const renderTasks = () => {
  const tasks = getVisibleTasks();

  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.classList.remove('hidden');
    if (state.searchQuery) {
      emptyTitle.textContent = 'No results found.';
      emptySub.textContent   = `No tasks match "${state.searchQuery}".`;
    } else if (state.filter === 'completed') {
      emptyTitle.textContent = 'No completed tasks!';
      emptySub.textContent   = 'Complete some tasks to see them here.';
    } else if (state.filter === 'active') {
      emptyTitle.textContent = 'All done! 🎉';
      emptySub.textContent   = 'You have no active tasks. Add one!';
    } else {
      emptyTitle.textContent = 'No tasks yet!';
      emptySub.textContent   = 'Add your first task above and start being productive 🚀';
    }
  } else {
    emptyState.classList.add('hidden');
    tasks.forEach((task, index) => {
      const card = buildTaskCard(task);
      card.style.animationDelay = `${index * 0.04}s`;
      taskList.appendChild(card);
    });
  }
};

/* ─── 10. DRAG-AND-DROP ─── */

/**
 * Attach drag-and-drop event listeners to a task card.
 */
const attachDragListeners = (li, id) => {
  li.addEventListener('dragstart', (e) => {
    state.dragSrcIndex = id;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    setTimeout(() => li.classList.add('dragging'), 0);
  });

  li.addEventListener('dragend', () => {
    li.classList.remove('dragging');
    document.querySelectorAll('.task-card.drag-over').forEach(el => el.classList.remove('drag-over'));
    state.dragSrcIndex = null;
  });

  li.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== state.dragSrcIndex) li.classList.add('drag-over');
  });

  li.addEventListener('dragleave', () => li.classList.remove('drag-over'));

  li.addEventListener('drop', (e) => {
    e.preventDefault();
    li.classList.remove('drag-over');
    if (id === state.dragSrcIndex) return;

    // Reorder state.tasks based on currently visible tasks
    const visibleIds = getVisibleTasks().map(t => t.id);
    const srcVisIdx  = visibleIds.indexOf(state.dragSrcIndex);
    const dstVisIdx  = visibleIds.indexOf(id);
    if (srcVisIdx === -1 || dstVisIdx === -1) return;

    // Map visible order to state.tasks
    const srcTask = state.tasks.find(t => t.id === state.dragSrcIndex);
    state.tasks.splice(state.tasks.indexOf(srcTask), 1);
    const dstTask = state.tasks.find(t => t.id === id);
    state.tasks.splice(state.tasks.indexOf(dstTask) + (srcVisIdx < dstVisIdx ? 1 : 0), 0, srcTask);

    saveTasks();
    renderTasks();
  });
};

/* ─── 11. FILTERING, SEARCHING & SORTING ─── */

/**
 * Set active filter (all/active/completed) and re-render.
 */
const setFilter = (filter) => {
  state.filter = filter;
  lsSave(STORAGE_KEYS.filter, filter);

  document.querySelectorAll('.filter-btn').forEach(btn => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive);
  });

  renderTasks();
};

/**
 * Set active sort and re-render.
 */
const setSort = (sort) => {
  state.sort = sort;
  lsSave(STORAGE_KEYS.sort, sort);

  document.querySelectorAll('.sort-btn').forEach(btn => {
    const isActive = btn.dataset.sort === sort;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive);
  });

  renderTasks();
};

// Search input handler (debounced)
const handleSearch = debounce((query) => {
  state.searchQuery = query.trim();
  renderTasks();
}, 200);

/* ─── 12. CATEGORIES ─── */

/**
 * Populate the category dropdown in the add-task form.
 */
const renderCategorySelect = () => {
  const sel = document.getElementById('task-category');
  sel.innerHTML = '';
  state.categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = `📁 ${cat}`;
    sel.appendChild(opt);
  });
};

/**
 * Render the sidebar category list with per-category task counts.
 */
const renderCategorySidebar = () => {
  const container = document.getElementById('category-list');
  container.innerHTML = '';

  // "All" category
  const allItem = createCategoryItem('All', 'all', state.tasks.length);
  container.appendChild(allItem);

  // Individual categories
  state.categories.forEach(cat => {
    const count = state.tasks.filter(t => t.category === cat).length;
    const item  = createCategoryItem(cat, cat, count);
    container.appendChild(item);
  });
};

/**
 * Build a single sidebar category item element.
 */
const createCategoryItem = (label, value, count) => {
  const item = document.createElement('div');
  item.className = `category-item${state.categoryFilter === value ? ' active' : ''}`;
  item.innerHTML = `<span>📁 ${sanitize(label)}</span><span class="category-count">${count}</span>`;
  item.addEventListener('click', () => {
    state.categoryFilter = value;
    renderCategorySidebar();
    renderTasks();
  });
  return item;
};

/**
 * Add a new user-defined category.
 */
const addCategory = () => {
  const name = prompt('Enter category name:');
  if (!name || !name.trim()) return;
  const trimmed = name.trim();
  if (state.categories.includes(trimmed)) { showToast('Category already exists.', 'warning'); return; }
  state.categories.push(trimmed);
  saveCategories();
  renderCategorySelect();
  renderCategorySidebar();
  showToast(`Category "${trimmed}" added!`, 'success');
};

/* ─── 13. STATS & PROGRESS ─── */

/**
 * Recompute and update all stats (counts + progress bar).
 */
const updateStats = () => {
  const total     = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const pending   = total - completed;
  const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;

  document.getElementById('total-count').textContent     = total;
  document.getElementById('completed-count').textContent = completed;
  document.getElementById('pending-count').textContent   = pending;
  document.getElementById('progress-fill').style.width   = `${pct}%`;
  document.getElementById('progress-pct').textContent    = `${pct}%`;

  const progressBarAria = document.getElementById('progress-bar-aria');
  progressBarAria.setAttribute('aria-valuenow', pct);

  // Update page title to reflect pending count
  document.title = pending > 0 ? `(${pending}) Taskify` : 'Taskify';

  // Also update category sidebar counts
  renderCategorySidebar();
};

/* ─── 14. THEME ─── */

/**
 * Apply the dark/light theme and persist preference.
 */
const setTheme = (isDark) => {
  state.isDark = isDark;
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  document.getElementById('theme-toggle-btn').textContent = isDark ? '☀️' : '🌙';
  lsSave(STORAGE_KEYS.theme, isDark);
};

/**
 * Apply a CSS accent color and update all relevant CSS variables.
 */
const applyAccentColor = (color) => {
  state.accentColor = color;
  document.documentElement.style.setProperty('--accent', color);

  // Derive dark variant (simple luminance shift)
  const darkColor = shadeColor(color, -20);
  document.documentElement.style.setProperty('--accent-dark', darkColor);
  document.documentElement.style.setProperty('--accent-light', hexToRgba(color, 0.15));
  lsSave(STORAGE_KEYS.accentColor, color);
};

/**
 * Darken or lighten a hex color by `percent`.
 */
const shadeColor = (hex, percent) => {
  let r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  r = Math.min(255, Math.max(0, r + percent));
  g = Math.min(255, Math.max(0, g + percent));
  b = Math.min(255, Math.max(0, b + percent));
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
};

/**
 * Convert a hex color to rgba string.
 */
const hexToRgba = (hex, alpha) => {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${alpha})`;
};

/* Theme Swatches */
const renderThemeSwatches = () => {
  const container = document.getElementById('theme-swatches');
  container.innerHTML = '';
  THEME_PRESETS.forEach(({ name, color }) => {
    const swatch = document.createElement('button');
    swatch.className = `theme-swatch${state.accentColor === color ? ' active' : ''}`;
    swatch.style.background = color;
    swatch.title = name;
    swatch.setAttribute('aria-label', `Set theme to ${name}`);
    swatch.addEventListener('click', () => {
      applyAccentColor(color);
      document.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      document.getElementById('custom-color-input').value = color;
    });
    container.appendChild(swatch);
  });
};

/* ─── 15. CALENDAR VIEW ─── */

/**
 * Render the calendar grid for the current calendar date.
 */
const renderCalendar = () => {
  const root = document.getElementById('calendar-root');
  root.innerHTML = '';

  const year  = state.calendarDate.getFullYear();
  const month = state.calendarDate.getMonth();
  const today = formatDate(new Date());

  // Nav header
  const nav = document.createElement('div');
  nav.className = 'calendar-nav';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'btn-icon';
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', 'Previous month');
  prevBtn.addEventListener('click', () => {
    state.calendarDate.setMonth(state.calendarDate.getMonth() - 1);
    renderCalendar();
  });

  const nextBtn = document.createElement('button');
  nextBtn.className = 'btn-icon';
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', 'Next month');
  nextBtn.addEventListener('click', () => {
    state.calendarDate.setMonth(state.calendarDate.getMonth() + 1);
    renderCalendar();
  });

  const title = document.createElement('h3');
  title.textContent = `${MONTH_NAMES[month]} ${year}`;

  nav.appendChild(prevBtn);
  nav.appendChild(title);
  nav.appendChild(nextBtn);
  root.appendChild(nav);

  // Calendar grid
  const grid = document.createElement('div');
  grid.className = 'cal-grid';

  // Day labels
  DAY_NAMES.forEach(d => {
    const label = document.createElement('div');
    label.className = 'cal-day-label';
    label.textContent = d;
    grid.appendChild(label);
  });

  // Days
  const firstDay  = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev  = new Date(year, month, 0).getDate();

  // Leading blank cells (previous month days)
  for (let i = firstDay - 1; i >= 0; i--) {
    const cell = document.createElement('div');
    cell.className = 'cal-day other-month';
    cell.textContent = daysInPrev - i;
    grid.appendChild(cell);
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const hasTasks = state.tasks.some(t => t.dueDate === dateStr);
    const cell = document.createElement('div');
    cell.className = `cal-day${dateStr === today ? ' today' : ''}${hasTasks ? ' has-tasks' : ''}`;
    cell.textContent = d;

    if (hasTasks) {
      const tasksOnDay = state.tasks.filter(t => t.dueDate === dateStr);
      cell.title = tasksOnDay.map(t => t.text).join('\n');
    }

    grid.appendChild(cell);
  }

  root.appendChild(grid);
};

/* ─── 16. IMPORT / EXPORT ─── */

/**
 * Export all tasks as a JSON file download.
 */
const exportTasks = () => {
  const data = {
    exported:   new Date().toISOString(),
    app:        'Taskify',
    version:    '1.0',
    tasks:      state.tasks,
    categories: state.categories,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `taskify-export-${formatDate(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Tasks exported!', 'success');
};

/**
 * Import tasks from a JSON file (merge, not overwrite).
 */
const importTasks = (file) => {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!Array.isArray(data.tasks)) throw new Error('Invalid format');

      let added = 0;
      data.tasks.forEach(task => {
        // Only add if ID doesn't already exist
        if (!state.tasks.find(t => t.id === task.id)) {
          state.tasks.push(task);
          added++;
        }
      });

      // Merge categories
      if (Array.isArray(data.categories)) {
        data.categories.forEach(cat => {
          if (!state.categories.includes(cat)) state.categories.push(cat);
        });
        saveCategories();
        renderCategorySelect();
      }

      saveTasks();
      renderTasks();
      updateStats();
      showToast(`Imported ${added} task${added !== 1 ? 's' : ''}!`, 'success');
    } catch {
      showToast('Import failed: invalid JSON format.', 'error');
    }
  };
  reader.readAsText(file);
};

/* ─── 17. VOICE INPUT ─── */

let recognition = null;
let isRecording  = false;

/**
 * Initialize the Speech Recognition API if available.
 */
const initVoiceInput = () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    document.getElementById('voice-btn').title = 'Voice input not supported in this browser';
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    document.getElementById('task-input').value = transcript;
    showToast(`🎤 "${transcript}"`, 'info', 2500);
  };

  recognition.onerror = (e) => {
    showToast(`Voice error: ${e.error}`, 'error');
    stopRecording();
  };

  recognition.onend = stopRecording;
};

const startRecording = () => {
  if (!recognition) { showToast('Voice input not supported.', 'warning'); return; }
  isRecording = true;
  recognition.start();
  document.getElementById('voice-btn').classList.add('recording');
  document.getElementById('voice-btn').title = 'Listening…';
};

const stopRecording = () => {
  isRecording = false;
  if (recognition) { try { recognition.stop(); } catch {} }
  document.getElementById('voice-btn').classList.remove('recording');
  document.getElementById('voice-btn').title = 'Voice input (hold to speak)';
};

/* ─── 18. KEYBOARD SHORTCUTS ─── */

/**
 * Global keyboard shortcut handler.
 */
const handleKeyboard = (e) => {
  // Escape: close modals / cancel editing
  if (e.key === 'Escape') {
    document.querySelectorAll('.confirm-overlay:not(.hidden)').forEach(o => {
      if (o.id !== 'confirm-overlay') o.classList.add('hidden');
    });
    confirmOverlay.classList.add('hidden');
    confirmCallback = null;

    // Close sidebar on mobile
    if (window.innerWidth <= 900) closeSidebar();
    return;
  }

  // Ignore shortcuts when typing in inputs
  if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
  if (document.activeElement.contentEditable === 'true') return;

  // '/' or 'f' → focus search
  if (e.key === '/' || e.key === 'f') {
    e.preventDefault();
    document.getElementById('search-input').focus();
  }

  // 'n' → focus add task input
  if (e.key === 'n') {
    e.preventDefault();
    document.getElementById('task-input').focus();
  }

  // 'd' → toggle dark mode
  if (e.key === 'd') setTheme(!state.isDark);
};

/* ─── 19. MOTIVATIONAL QUOTES ─── */

/**
 * Pick a random quote and display it in the footer.
 */
const showRandomQuote = () => {
  const el = document.getElementById('quote-text');
  el.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
};

/* ─── 20. REMINDER NOTIFICATIONS ─── */

/**
 * Request notification permission and schedule a reminder for a task with a due date.
 */
const scheduleReminder = (task) => {
  if (!task.dueDate || !('Notification' in window)) return;

  const requestAndSchedule = () => {
    const daysLeft = getDaysLeft(task.dueDate);
    if (daysLeft !== 1) return; // Only notify for tasks due tomorrow

    const delay = 5000; // Show 5s after adding (demo mode; in production this would be a real timer)
    setTimeout(() => {
      if (Notification.permission === 'granted') {
        new Notification('Taskify Reminder 📅', {
          body: `"${task.text}" is due tomorrow!`,
          icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" rx="16" fill="%236C63FF"/><path d="M16 28L24 36L40 20" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        });
      }
    }, delay);
  };

  if (Notification.permission === 'granted') {
    requestAndSchedule();
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') requestAndSchedule();
    });
  }
};

/* ─── 21. SIDEBAR / RESPONSIVE ─── */

let sidebarOverlay = null;

/**
 * Create and inject the sidebar overlay element for mobile.
 */
const createSidebarOverlay = () => {
  sidebarOverlay = document.createElement('div');
  sidebarOverlay.className = 'sidebar-overlay';
  sidebarOverlay.addEventListener('click', closeSidebar);
  document.body.appendChild(sidebarOverlay);
};

const openSidebar = () => {
  document.getElementById('sidebar').classList.add('open');
  sidebarOverlay.classList.add('active');
  document.getElementById('hamburger-btn').setAttribute('aria-expanded', 'true');
};

const closeSidebar = () => {
  document.getElementById('sidebar').classList.remove('open');
  sidebarOverlay.classList.remove('active');
  document.getElementById('hamburger-btn').setAttribute('aria-expanded', 'false');
};

const toggleSidebar = () => {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
};

/* ─── 22. EVENT LISTENERS (BOOTSTRAP) ─── */

const bootEventListeners = () => {

  /* ── Task Form Submit ── */
  document.getElementById('task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text     = document.getElementById('task-input').value;
    const category = document.getElementById('task-category').value;
    const priority = document.getElementById('task-priority').value;
    const dueDate  = document.getElementById('task-due').value;

    if (!text.trim()) {
      showToast('Please enter a task description.', 'warning');
      document.getElementById('task-input').focus();
      return;
    }

    addTask(text, category, priority, dueDate);
    document.getElementById('task-input').value = '';
    document.getElementById('task-due').value   = '';
    document.getElementById('task-input').focus();
  });

  /* ── Search ── */
  document.getElementById('search-input').addEventListener('input', (e) => {
    handleSearch(e.target.value);
  });

  /* ── Filter Buttons ── */
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  /* ── Sort Buttons ── */
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => setSort(btn.dataset.sort));
  });

  /* ── Clear Completed ── */
  document.getElementById('clear-completed-btn').addEventListener('click', clearCompleted);

  /* ── Dark Mode Toggle ── */
  document.getElementById('theme-toggle-btn').addEventListener('click', () => setTheme(!state.isDark));

  /* ── Add Category ── */
  document.getElementById('add-category-btn').addEventListener('click', addCategory);

  /* ── Sidebar Hamburger ── */
  document.getElementById('hamburger-btn').addEventListener('click', toggleSidebar);
  document.getElementById('sidebar-close-btn').addEventListener('click', closeSidebar);

  /* ── Calendar ── */
  document.getElementById('open-calendar-btn').addEventListener('click', () => {
    renderCalendar();
    document.getElementById('calendar-overlay').classList.remove('hidden');
  });
  document.getElementById('close-calendar-btn').addEventListener('click', () => {
    document.getElementById('calendar-overlay').classList.add('hidden');
  });
  document.getElementById('calendar-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('calendar-overlay'))
      document.getElementById('calendar-overlay').classList.add('hidden');
  });

  /* ── Theme Picker ── */
  document.getElementById('open-theme-btn').addEventListener('click', () => {
    renderThemeSwatches();
    document.getElementById('theme-overlay').classList.remove('hidden');
  });
  document.getElementById('close-theme-btn').addEventListener('click', () => {
    document.getElementById('theme-overlay').classList.add('hidden');
  });
  document.getElementById('theme-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('theme-overlay'))
      document.getElementById('theme-overlay').classList.add('hidden');
  });
  document.getElementById('custom-color-input').addEventListener('input', (e) => {
    applyAccentColor(e.target.value);
    document.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
  });

  /* ── Import / Export ── */
  document.getElementById('open-io-btn').addEventListener('click', () => {
    document.getElementById('io-overlay').classList.remove('hidden');
  });
  document.getElementById('close-io-btn').addEventListener('click', () => {
    document.getElementById('io-overlay').classList.add('hidden');
  });
  document.getElementById('io-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('io-overlay'))
      document.getElementById('io-overlay').classList.add('hidden');
  });
  document.getElementById('export-btn').addEventListener('click', exportTasks);
  document.getElementById('import-file-input').addEventListener('change', (e) => {
    importTasks(e.target.files[0]);
    e.target.value = ''; // Reset so same file can be re-imported
  });

  /* ── Voice Input ── */
  const voiceBtn = document.getElementById('voice-btn');
  voiceBtn.addEventListener('mousedown',   startRecording);
  voiceBtn.addEventListener('mouseup',     stopRecording);
  voiceBtn.addEventListener('mouseleave',  stopRecording);
  voiceBtn.addEventListener('touchstart',  (e) => { e.preventDefault(); startRecording(); });
  voiceBtn.addEventListener('touchend',    stopRecording);

  /* ── Keyboard Shortcuts ── */
  document.addEventListener('keydown', handleKeyboard);
};

/* ─── 23. INIT ─── */

/**
 * Main initialization function – loads persisted state and renders the app.
 */
const init = () => {
  // Load persisted data
  state.tasks      = lsLoad(STORAGE_KEYS.tasks,      []);
  state.categories = lsLoad(STORAGE_KEYS.categories, state.categories);
  state.filter     = lsLoad(STORAGE_KEYS.filter,     'all');
  state.sort       = lsLoad(STORAGE_KEYS.sort,       'created');

  const savedDark  = lsLoad(STORAGE_KEYS.theme, null);
  const savedColor = lsLoad(STORAGE_KEYS.accentColor, null);

  // Apply persisted theme
  if (savedDark !== null) {
    setTheme(savedDark);
  } else {
    // Respect system preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark);
  }

  // Apply persisted accent color
  if (savedColor) applyAccentColor(savedColor);

  // Apply persisted filter/sort
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const isActive = btn.dataset.filter === state.filter;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive);
  });

  document.querySelectorAll('.sort-btn').forEach(btn => {
    const isActive = btn.dataset.sort === state.sort;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive);
  });

  // Set default due date to today
  document.getElementById('task-due').value = formatDate(new Date());

  // Build the UI
  renderCategorySelect();
  renderCategorySidebar();
  renderTasks();
  updateStats();
  showRandomQuote();

  // Boot features
  createSidebarOverlay();
  initVoiceInput();
  bootEventListeners();

  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (lsLoad(STORAGE_KEYS.theme) === null) setTheme(e.matches);
  });

  // Rotate quote every 30 seconds
  setInterval(showRandomQuote, 30000);

  // Start loading screen
  initLoadingScreen();
};

// Kick off when DOM is ready
document.addEventListener('DOMContentLoaded', init);
