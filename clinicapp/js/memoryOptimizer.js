/**
 * Memory Optimization System
 * Advanced memory management and garbage collection
 */

class MemoryOptimizer {
    constructor() {
        this.memoryThresholds = {
            warning: 75 * 1024 * 1024,  // 75MB
            critical: 100 * 1024 * 1024, // 100MB
            cleanup: 50 * 1024 * 1024    // 50MB
        };
        
        this.cleanupStrategies = [];
        this.memoryStats = [];
        this.isOptimizing = false;
        
        this.initializeMemoryOptimization();
    }
    
    initializeMemoryOptimization() {
        this.registerCleanupStrategies();
        this.startMemoryMonitoring();
        this.optimizeEventListeners();
        
        console.log('Memory Optimizer initialized');
    }
    
    registerCleanupStrategies() {
        // Strategy 1: Clear old cache entries
        this.cleanupStrategies.push({
            name: 'clearOldCache',
            priority: 1,
            execute: () => this.clearOldCacheEntries()
        });
        
        // Strategy 2: Clear search history
        this.cleanupStrategies.push({
            name: 'clearSearchHistory',
            priority: 2,
            execute: () => this.clearOldSearchHistory()
        });
        
        // Strategy 3: Clear performance metrics
        this.cleanupStrategies.push({
            name: 'clearMetrics',
            priority: 3,
            execute: () => this.clearOldMetrics()
        });
        
        // Strategy 4: Clear DOM cache
        this.cleanupStrategies.push({
            name: 'clearDOMCache',
            priority: 4,
            execute: () => this.clearDOMCache()
        });
        
        // Strategy 5: Force garbage collection
        this.cleanupStrategies.push({
            name: 'forceGC',
            priority: 5,
            execute: () => this.forceGarbageCollection()
        });
    }
    
    startMemoryMonitoring() {
        // Monitor memory every 30 seconds
        setInterval(() => {
            this.checkMemoryUsage();
        }, 30000);
        
        // Monitor on page visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page is hidden, good time to cleanup
                setTimeout(() => this.performLightCleanup(), 1000);
            }
        });
        
        // Monitor on low memory events (if supported)
        if ('memory' in navigator) {
            navigator.memory.addEventListener('memorywarning', () => {
                this.performEmergencyCleanup();
            });
        }
    }
    
    checkMemoryUsage() {
        if (!('memory' in performance)) return;
        
        const memInfo = performance.memory;
        const usedMemory = memInfo.usedJSHeapSize;
        
        // Log memory stats
        this.memoryStats.push({
            timestamp: Date.now(),
            used: usedMemory,
            total: memInfo.totalJSHeapSize,
            limit: memInfo.jsHeapSizeLimit
        });
        
        // Keep only recent stats
        if (this.memoryStats.length > 100) {
            this.memoryStats = this.memoryStats.slice(-50);
        }
        
        // Check thresholds
        if (usedMemory > this.memoryThresholds.critical) {
            this.performEmergencyCleanup();
        } else if (usedMemory > this.memoryThresholds.warning) {
            this.performStandardCleanup();
        }
    }
    
    async performLightCleanup() {
        if (this.isOptimizing) return;
        
        console.log('Performing light memory cleanup...');
        this.isOptimizing = true;
        
        try {
            // Execute low-priority strategies
            await this.executeCleanupStrategy('clearOldCache');
            await this.executeCleanupStrategy('clearMetrics');
            
        } catch (error) {
            console.error('Error in light cleanup:', error);
        } finally {
            this.isOptimizing = false;
        }
    }
    
    async performStandardCleanup() {
        if (this.isOptimizing) return;
        
        console.log('Performing standard memory cleanup...');
        this.isOptimizing = true;
        
        try {
            // Execute medium-priority strategies
            await this.executeCleanupStrategy('clearOldCache');
            await this.executeCleanupStrategy('clearSearchHistory');
            await this.executeCleanupStrategy('clearMetrics');
            
            // Show notification
            if (window.notificationSystem) {
                window.notificationSystem.info('تم تحسين استهلاك الذاكرة', {
                    icon: '🧹',
                    duration: 3000
                });
            }
            
        } catch (error) {
            console.error('Error in standard cleanup:', error);
        } finally {
            this.isOptimizing = false;
        }
    }
    
    async performEmergencyCleanup() {
        if (this.isOptimizing) return;
        
        console.warn('Performing emergency memory cleanup!');
        this.isOptimizing = true;
        
        try {
            // Execute all cleanup strategies
            for (const strategy of this.cleanupStrategies) {
                await this.executeCleanupStrategy(strategy.name);
                // Small delay between strategies
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            
            // Show warning notification
            if (window.notificationSystem) {
                window.notificationSystem.warning('تم تنظيف الذاكرة بسبب الاستهلاك العالي', {
                    icon: '⚠️',
                    duration: 5000
                });
            }
            
        } catch (error) {
            console.error('Error in emergency cleanup:', error);
        } finally {
            this.isOptimizing = false;
        }
    }
    
    async executeCleanupStrategy(strategyName) {
        const strategy = this.cleanupStrategies.find(s => s.name === strategyName);
        if (!strategy) return;
        
        try {
            const startTime = performance.now();
            await strategy.execute();
            const duration = performance.now() - startTime;
            
            console.log(`Cleanup strategy "${strategyName}" completed in ${duration.toFixed(2)}ms`);
        } catch (error) {
            console.error(`Error executing cleanup strategy "${strategyName}":`, error);
        }
    }
    
    // Cleanup strategy implementations
    clearOldCacheEntries() {
        let cleared = 0;
        
        // Clear performance manager cache
        if (window.performanceManager && window.performanceManager.cache) {
            const cache = window.performanceManager.cache;
            const now = Date.now();
            const keysToDelete = [];
            
            for (const [key, cached] of cache) {
                if (now - cached.timestamp > cached.ttl) {
                    keysToDelete.push(key);
                }
            }
            
            keysToDelete.forEach(key => cache.delete(key));
            cleared += keysToDelete.length;
        }
        
        // Clear smart search cache
        if (window.smartSearch && window.smartSearch.searchCache) {
            const oldSize = window.smartSearch.searchCache.size;
            window.smartSearch.searchCache.clear();
            cleared += oldSize;
        }
        
        console.log(`Cleared ${cleared} cache entries`);
        return cleared;
    }
    
    clearOldSearchHistory() {
        let cleared = 0;
        
        if (window.smartSearch && window.smartSearch.searchHistory) {
            const oldLength = window.smartSearch.searchHistory.length;
            window.smartSearch.searchHistory = window.smartSearch.searchHistory.slice(0, 5); // Keep only 5 recent
            cleared = oldLength - window.smartSearch.searchHistory.length;
            
            // Update localStorage
            try {
                localStorage.setItem('searchHistory', JSON.stringify(window.smartSearch.searchHistory));
            } catch (error) {
                console.warn('Could not update search history:', error);
            }
        }
        
        console.log(`Cleared ${cleared} old search history entries`);
        return cleared;
    }
    
    clearOldMetrics() {
        let cleared = 0;
        
        if (window.performanceManager && window.performanceManager.performanceMetrics) {
            const oldLength = window.performanceManager.performanceMetrics.length;
            window.performanceManager.performanceMetrics = 
                window.performanceManager.performanceMetrics.slice(-20); // Keep only 20 recent
            cleared = oldLength - window.performanceManager.performanceMetrics.length;
        }
        
        // Clear memory stats
        if (this.memoryStats.length > 20) {
            const oldLength = this.memoryStats.length;
            this.memoryStats = this.memoryStats.slice(-10);
            cleared += oldLength - this.memoryStats.length;
        }
        
        console.log(`Cleared ${cleared} old metric entries`);
        return cleared;
    }
    
    clearDOMCache() {
        let cleared = 0;
        
        // Clear any cached DOM elements
        const cachedElements = document.querySelectorAll('[data-cached]');
        cachedElements.forEach(element => {
            element.removeAttribute('data-cached');
            cleared++;
        });
        
        // Clear any temporary elements
        const tempElements = document.querySelectorAll('.temp-element, .cached-content');
        tempElements.forEach(element => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
                cleared++;
            }
        });
        
        console.log(`Cleared ${cleared} DOM cache entries`);
        return cleared;
    }
    
    forceGarbageCollection() {
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
            console.log('Forced garbage collection');
            return true;
        }
        
        // Alternative: create and destroy large objects to trigger GC
        try {
            const largeArray = new Array(1000000).fill(null);
            largeArray.length = 0;
            console.log('Triggered garbage collection via large object');
            return true;
        } catch (error) {
            console.warn('Could not trigger garbage collection:', error);
            return false;
        }
    }
    
    // Event listener optimization
    optimizeEventListeners() {
        // Use passive listeners where possible
        const passiveEvents = ['scroll', 'touchstart', 'touchmove', 'wheel'];
        
        passiveEvents.forEach(eventType => {
            const originalAddEventListener = EventTarget.prototype.addEventListener;
            
            EventTarget.prototype.addEventListener = function(type, listener, options) {
                if (passiveEvents.includes(type) && typeof options !== 'object') {
                    options = { passive: true };
                } else if (passiveEvents.includes(type) && typeof options === 'object' && options.passive === undefined) {
                    options.passive = true;
                }
                
                return originalAddEventListener.call(this, type, listener, options);
            };
        });
    }
    
    // Memory usage analysis
    getMemoryAnalysis() {
        if (!('memory' in performance)) {
            return { error: 'Memory API not available' };
        }
        
        const current = performance.memory;
        const recentStats = this.memoryStats.slice(-10);
        
        const analysis = {
            current: {
                used: `${(current.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
                total: `${(current.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
                limit: `${(current.jsHeapSizeLimit / 1024 / 1024).toFixed(2)}MB`,
                percentage: `${((current.usedJSHeapSize / current.jsHeapSizeLimit) * 100).toFixed(1)}%`
            },
            trend: this.calculateMemoryTrend(recentStats),
            recommendations: this.getMemoryRecommendations(current)
        };
        
        return analysis;
    }
    
    calculateMemoryTrend(stats) {
        if (stats.length < 2) return 'insufficient_data';
        
        const first = stats[0].used;
        const last = stats[stats.length - 1].used;
        const change = ((last - first) / first) * 100;
        
        if (change > 10) return 'increasing';
        if (change < -10) return 'decreasing';
        return 'stable';
    }
    
    getMemoryRecommendations(memInfo) {
        const usagePercentage = (memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit) * 100;
        const recommendations = [];
        
        if (usagePercentage > 80) {
            recommendations.push('استهلاك ذاكرة عالي جداً - يُنصح بإعادة تحميل الصفحة');
        } else if (usagePercentage > 60) {
            recommendations.push('استهلاك ذاكرة مرتفع - سيتم التنظيف التلقائي');
        } else if (usagePercentage < 30) {
            recommendations.push('استهلاك ذاكرة مثالي');
        }
        
        return recommendations;
    }
    
    // Public API
    async manualCleanup() {
        if (this.isOptimizing) {
            console.log('Cleanup already in progress');
            return false;
        }
        
        await this.performStandardCleanup();
        
        if (window.notificationSystem) {
            window.notificationSystem.success('تم تنظيف الذاكرة بنجاح', {
                icon: '🧹',
                duration: 3000
            });
        }
        
        return true;
    }
    
    getStats() {
        return {
            memoryAnalysis: this.getMemoryAnalysis(),
            cleanupStrategies: this.cleanupStrategies.length,
            isOptimizing: this.isOptimizing,
            recentStats: this.memoryStats.slice(-5)
        };
    }
    
    // Optimize specific components
    optimizeSearchResults() {
        // Remove old search result elements
        const oldResults = document.querySelectorAll('.search-result-card[data-old="true"]');
        oldResults.forEach(element => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
        });
        
        // Mark current results as old for next cleanup
        const currentResults = document.querySelectorAll('.search-result-card');
        currentResults.forEach(element => {
            element.setAttribute('data-old', 'true');
        });
    }
    
    optimizeFormData() {
        // Clear form validation cache
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            // Clear any cached validation data
            if (form._validationCache) {
                delete form._validationCache;
            }
        });
    }
    
    // Emergency memory management
    async handleMemoryPressure() {
        console.warn('Memory pressure detected - performing emergency cleanup');
        
        // Clear all non-essential data
        await this.performEmergencyCleanup();
        
        // Suggest page reload if still high
        setTimeout(() => {
            if (this.getCurrentMemoryUsage() > this.memoryThresholds.critical) {
                if (window.notificationSystem) {
                    window.notificationSystem.warning(
                        'استهلاك الذاكرة لا يزال عالياً - يُنصح بإعادة تحميل الصفحة',
                        {
                            persistent: true,
                            icon: '🔄'
                        }
                    );
                }
            }
        }, 5000);
    }
    
    getCurrentMemoryUsage() {
        if ('memory' in performance) {
            return performance.memory.usedJSHeapSize;
        }
        return 0;
    }
    
    // Proactive optimization
    scheduleProactiveCleanup() {
        // Clean up every 5 minutes during active use
        setInterval(() => {
            if (!document.hidden && !this.isOptimizing) {
                this.performLightCleanup();
            }
        }, 300000); // 5 minutes
        
        // More aggressive cleanup every 15 minutes
        setInterval(() => {
            if (!this.isOptimizing) {
                this.performStandardCleanup();
            }
        }, 900000); // 15 minutes
    }
}

// Initialize memory optimizer
document.addEventListener('DOMContentLoaded', () => {
    window.memoryOptimizer = new MemoryOptimizer();
    
    // Schedule proactive cleanup
    setTimeout(() => {
        if (window.memoryOptimizer) {
            window.memoryOptimizer.scheduleProactiveCleanup();
        }
    }, 5000);
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MemoryOptimizer;
}