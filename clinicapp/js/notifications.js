/**
 * Enhanced Notification System with Performance Optimization
 * Provides better user feedback and performance indicators
 */

class NotificationSystem {
    constructor() {
        this.notifications = [];
        this.maxNotifications = 5;
        this.defaultDuration = 4000;
        this.container = null;
        
        this.initializeNotificationSystem();
    }
    
    initializeNotificationSystem() {
        this.createNotificationContainer();
        this.setupPerformanceNotifications();
        console.log('Enhanced Notification System initialized');
    }
    
    createNotificationContainer() {
        // Create notification container if it doesn't exist
        this.container = document.getElementById('notification-container');
        
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notification-container';
            this.container.className = 'fixed top-4 right-4 z-50 space-y-2 max-w-sm';
            document.body.appendChild(this.container);
        }
    }
    
    show(message, type = 'info', options = {}) {
        const {
            duration = this.defaultDuration,
            persistent = false,
            showProgress = true,
            icon = null
        } = options;
        
        const notification = this.createNotification(message, type, {
            duration,
            persistent,
            showProgress,
            icon
        });
        
        this.addNotification(notification);
        
        if (!persistent) {
            setTimeout(() => {
                this.removeNotification(notification.id);
            }, duration);
        }
        
        return notification.id;
    }
    
    createNotification(message, type, options) {
        const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        const typeConfig = {
            success: {
                bgColor: 'bg-green-500',
                textColor: 'text-white',
                icon: '✅',
                borderColor: 'border-green-600'
            },
            error: {
                bgColor: 'bg-red-500',
                textColor: 'text-white',
                icon: '❌',
                borderColor: 'border-red-600'
            },
            warning: {
                bgColor: 'bg-yellow-500',
                textColor: 'text-white',
                icon: '⚠️',
                borderColor: 'border-yellow-600'
            },
            info: {
                bgColor: 'bg-blue-500',
                textColor: 'text-white',
                icon: 'ℹ️',
                borderColor: 'border-blue-600'
            },
            performance: {
                bgColor: 'bg-purple-500',
                textColor: 'text-white',
                icon: '⚡',
                borderColor: 'border-purple-600'
            }
        };
        
        const config = typeConfig[type] || typeConfig.info;
        const icon = options.icon || config.icon;
        
        const notificationElement = document.createElement('div');
        notificationElement.id = id;
        notificationElement.className = `notification-item ${config.bgColor} ${config.textColor} p-4 rounded-lg shadow-lg border-l-4 ${config.borderColor} transform translate-x-full transition-all duration-300 ease-out`;
        
        notificationElement.innerHTML = `
            <div class="flex items-start">
                <div class="flex-shrink-0 ml-3">
                    <span class="text-xl">${icon}</span>
                </div>
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-bold leading-5 break-words">${message}</p>
                    ${options.showProgress ? `
                        <div class="mt-2 bg-white bg-opacity-20 rounded-full h-1 overflow-hidden">
                            <div class="progress-bar bg-white h-full rounded-full transition-all duration-100 ease-linear" style="width: 100%"></div>
                        </div>
                    ` : ''}
                </div>
                ${!options.persistent ? `
                    <button class="flex-shrink-0 mr-2 text-white hover:text-gray-200 focus:outline-none" onclick="window.notificationSystem.removeNotification('${id}')">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                ` : ''}
            </div>
        `;
        
        return {
            id,
            element: notificationElement,
            type,
            message,
            timestamp: Date.now(),
            duration: options.duration
        };
    }
    
    addNotification(notification) {
        // Remove oldest notification if at max capacity
        if (this.notifications.length >= this.maxNotifications) {
            const oldest = this.notifications.shift();
            this.removeNotificationElement(oldest.id);
        }
        
        this.notifications.push(notification);
        this.container.appendChild(notification.element);
        
        // Trigger animation
        requestAnimationFrame(() => {
            notification.element.classList.remove('translate-x-full');
            notification.element.classList.add('translate-x-0');
        });
        
        // Start progress animation if enabled
        const progressBar = notification.element.querySelector('.progress-bar');
        if (progressBar && notification.duration) {
            setTimeout(() => {
                progressBar.style.width = '0%';
                progressBar.style.transitionDuration = `${notification.duration}ms`;
            }, 100);
        }
    }
    
    removeNotification(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (!notification) return;
        
        // Animate out
        notification.element.classList.add('translate-x-full', 'opacity-0');
        
        setTimeout(() => {
            this.removeNotificationElement(id);
        }, 300);
    }
    
    removeNotificationElement(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification && notification.element.parentNode) {
            notification.element.parentNode.removeChild(notification.element);
        }
        
        this.notifications = this.notifications.filter(n => n.id !== id);
    }
    
    // Performance-specific notifications
    setupPerformanceNotifications() {
        // Monitor search performance
        this.monitorSearchPerformance();
        
        // Monitor memory usage
        this.monitorMemoryUsage();
        
        // Monitor cache performance
        this.monitorCachePerformance();
    }
    
    monitorSearchPerformance() {
        // Override smart search to show performance notifications
        const originalPerformSearch = window.smartSearch?.performSmartSearch;
        
        if (originalPerformSearch) {
            window.smartSearch.performSmartSearch = async function(query) {
                const startTime = performance.now();
                const result = await originalPerformSearch.call(this, query);
                const duration = performance.now() - startTime;
                
                // Show performance notification for slow searches
                if (duration > 500) {
                    window.notificationSystem.show(
                        `البحث استغرق ${duration.toFixed(0)} مللي ثانية - قد تحتاج لتحسين الأداء`,
                        'warning',
                        { duration: 3000, icon: '🐌' }
                    );
                } else if (duration < 100) {
                    // Show fast search indicator occasionally
                    if (Math.random() < 0.1) { // 10% chance
                        window.notificationSystem.show(
                            `بحث سريع! ${duration.toFixed(0)} مللي ثانية`,
                            'performance',
                            { duration: 2000, icon: '⚡' }
                        );
                    }
                }
                
                return result;
            };
        }
    }
    
    monitorMemoryUsage() {
        setInterval(() => {
            if ('memory' in performance) {
                const memInfo = performance.memory;
                const usedMB = memInfo.usedJSHeapSize / 1024 / 1024;
                
                if (usedMB > 100) { // Over 100MB
                    this.show(
                        `استهلاك ذاكرة عالي: ${usedMB.toFixed(1)} ميجابايت`,
                        'warning',
                        { duration: 5000, icon: '🧠' }
                    );
                }
            }
        }, 60000); // Check every minute
    }
    
    monitorCachePerformance() {
        setInterval(() => {
            if (window.performanceManager) {
                const stats = window.performanceManager.getStats();
                const hitRate = parseFloat(stats.cache.hitRate);
                
                if (hitRate < 50) { // Less than 50% hit rate
                    this.show(
                        `معدل الكاش منخفض: ${hitRate.toFixed(1)}% - قد يؤثر على الأداء`,
                        'info',
                        { duration: 4000, icon: '📊' }
                    );
                }
            }
        }, 120000); // Check every 2 minutes
    }
    
    // Quick notification methods
    success(message, options = {}) {
        return this.show(message, 'success', options);
    }
    
    error(message, options = {}) {
        return this.show(message, 'error', { duration: 6000, ...options });
    }
    
    warning(message, options = {}) {
        return this.show(message, 'warning', { duration: 5000, ...options });
    }
    
    info(message, options = {}) {
        return this.show(message, 'info', options);
    }
    
    performance(message, options = {}) {
        return this.show(message, 'performance', { duration: 3000, ...options });
    }
    
    // Clear all notifications
    clearAll() {
        this.notifications.forEach(notification => {
            this.removeNotification(notification.id);
        });
    }
    
    // Get notification stats
    getStats() {
        return {
            active: this.notifications.length,
            total: this.notifications.length,
            types: this.notifications.reduce((acc, n) => {
                acc[n.type] = (acc[n.type] || 0) + 1;
                return acc;
            }, {})
        };
    }
}

// Initialize notification system
document.addEventListener('DOMContentLoaded', () => {
    window.notificationSystem = new NotificationSystem();
    
    // Replace old notification system if it exists
    if (window.uiHandlers && window.uiHandlers.showNotification) {
        const originalShowNotification = window.uiHandlers.showNotification;
        
        window.uiHandlers.showNotification = function(message, type = 'info') {
            if (window.notificationSystem) {
                return window.notificationSystem.show(message, type);
            } else {
                return originalShowNotification.call(this, message, type);
            }
        };
    }
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NotificationSystem;
}