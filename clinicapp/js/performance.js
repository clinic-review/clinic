/**
 * Performance Optimization System
 * Handles caching, lazy loading, and memory management
 */

class PerformanceManager {
    constructor() {
        this.cache = new Map();
        this.maxCacheSize = 200;
        this.cacheHits = 0;
        this.cacheMisses = 0;
        this.performanceMetrics = [];
        this.memoryThreshold = 50 * 1024 * 1024; // 50MB
        
        this.initializePerformanceMonitoring();
    }
    
    initializePerformanceMonitoring() {
        try {
            // Monitor memory usage
            this.startMemoryMonitoring();
            
            // Optimize images and assets
            this.optimizeAssets();
            
            // Setup lazy loading
            this.setupLazyLoading();
            
            // Preload critical resources
            this.preloadCriticalResources();
            
            console.log('Performance Manager initialized successfully');
        } catch (error) {
            console.error('Error initializing Performance Manager:', error);
        }
    }
    
    // Memory Management
    startMemoryMonitoring() {
        setInterval(() => {
            this.checkMemoryUsage();
        }, 30000); // Check every 30 seconds
    }
    
    checkMemoryUsage() {
        if ('memory' in performance) {
            const memInfo = performance.memory;
            const usedMemory = memInfo.usedJSHeapSize;
            
            if (usedMemory > this.memoryThreshold) {
                console.warn(`High memory usage detected: ${(usedMemory / 1024 / 1024).toFixed(2)}MB`);
                this.performMemoryCleanup();
            }
            
            // Log memory stats
            this.logPerformanceMetric('memory', {
                used: usedMemory,
                total: memInfo.totalJSHeapSize,
                limit: memInfo.jsHeapSizeLimit
            });
        }
    }
    
    performMemoryCleanup() {
        console.log('Performing memory cleanup...');
        
        // Clear old cache entries
        this.cleanupCache();
        
        // Clear old performance metrics
        if (this.performanceMetrics.length > 100) {
            this.performanceMetrics = this.performanceMetrics.slice(-50);
        }
        
        // Clear search cache if it exists
        if (window.smartSearch && window.smartSearch.searchCache) {
            window.smartSearch.searchCache.clear();
        }
        
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
        }
        
        console.log('Memory cleanup completed');
    }
    
    // Cache Management with LRU
    setCache(key, value, ttl = 300000) { // 5 minutes default TTL
        // Implement LRU eviction
        if (this.cache.size >= this.maxCacheSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        this.cache.set(key, {
            value,
            timestamp: Date.now(),
            ttl,
            accessCount: 0
        });
    }
    
    getCache(key) {
        const cached = this.cache.get(key);
        
        if (!cached) {
            this.cacheMisses++;
            return null;
        }
        
        // Check if expired
        if (Date.now() - cached.timestamp > cached.ttl) {
            this.cache.delete(key);
            this.cacheMisses++;
            return null;
        }
        
        // Update access info
        cached.accessCount++;
        cached.lastAccess = Date.now();
        
        this.cacheHits++;
        return cached.value;
    }
    
    cleanupCache() {
        const now = Date.now();
        const keysToDelete = [];
        
        for (const [key, cached] of this.cache) {
            if (now - cached.timestamp > cached.ttl) {
                keysToDelete.push(key);
            }
        }
        
        keysToDelete.forEach(key => this.cache.delete(key));
        
        console.log(`Cleaned up ${keysToDelete.length} expired cache entries`);
    }
    
    // Asset Optimization
    optimizeAssets() {
        // Optimize images
        this.optimizeImages();
        
        // Preload fonts
        this.preloadFonts();
        
        // Optimize CSS delivery
        this.optimizeCSSDelivery();
    }
    
    optimizeImages() {
        const images = document.querySelectorAll('img');
        images.forEach(img => {
            // Add loading="lazy" for better performance
            if (!img.hasAttribute('loading')) {
                img.setAttribute('loading', 'lazy');
            }
            
            // Add decoding="async" for better performance
            if (!img.hasAttribute('decoding')) {
                img.setAttribute('decoding', 'async');
            }
        });
    }
    
    preloadFonts() {
        // Preload critical fonts
        const fontPreload = document.createElement('link');
        fontPreload.rel = 'preload';
        fontPreload.href = 'https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;600;700;800&display=swap';
        fontPreload.as = 'style';
        fontPreload.crossOrigin = 'anonymous';
        
        document.head.appendChild(fontPreload);
    }
    
    optimizeCSSDelivery() {
        // Add critical CSS inlining hint
        const criticalCSS = document.createElement('style');
        criticalCSS.textContent = `
            /* Critical CSS for above-the-fold content */
            body { font-family: 'Tajawal', sans-serif; direction: rtl; }
            .hidden { display: none !important; }
            .flex { display: flex; }
            .items-center { align-items: center; }
            .justify-center { justify-content: center; }
            .min-h-screen { min-height: 100vh; }
        `;
        
        document.head.insertBefore(criticalCSS, document.head.firstChild);
    }
    
    // Lazy Loading System
    setupLazyLoading() {
        // Setup intersection observer for lazy loading
        if ('IntersectionObserver' in window) {
            this.lazyLoadObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        this.loadLazyElement(entry.target);
                        this.lazyLoadObserver.unobserve(entry.target);
                    }
                });
            }, {
                rootMargin: '50px 0px', // Load 50px before element comes into view
                threshold: 0.1
            });
        }
        
        // Mark elements for lazy loading
        this.markLazyElements();
    }
    
    markLazyElements() {
        // Mark heavy content for lazy loading
        const heavyElements = document.querySelectorAll('.prescription-list, .search-results, .patient-cards');
        heavyElements.forEach(element => {
            element.classList.add('lazy-load');
            if (this.lazyLoadObserver) {
                this.lazyLoadObserver.observe(element);
            }
        });
    }
    
    loadLazyElement(element) {
        // Load content when element comes into view
        element.classList.remove('lazy-load');
        element.classList.add('lazy-loaded');
        
        // Trigger any pending operations
        const event = new CustomEvent('lazyLoaded', { detail: { element } });
        element.dispatchEvent(event);
    }
    
    // Preload Critical Resources
    preloadCriticalResources() {
        // Preload critical JavaScript modules
        const criticalModules = [
            'js/services.js',
            'js/validation.js',
            'js/uiHandlers.js'
        ];
        
        criticalModules.forEach(module => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.href = module;
            link.as = 'script';
            document.head.appendChild(link);
        });
    }
    
    // Performance Measurement
    measurePerformance(operation, fn) {
        return async (...args) => {
            const startTime = performance.now();
            const startMemory = this.getCurrentMemoryUsage();
            
            try {
                const result = await fn.apply(this, args);
                const endTime = performance.now();
                const endMemory = this.getCurrentMemoryUsage();
                
                const metrics = {
                    operation,
                    duration: endTime - startTime,
                    memoryDelta: endMemory - startMemory,
                    timestamp: Date.now(),
                    success: true
                };
                
                this.logPerformanceMetric(operation, metrics);
                
                return result;
            } catch (error) {
                const endTime = performance.now();
                
                const metrics = {
                    operation,
                    duration: endTime - startTime,
                    timestamp: Date.now(),
                    success: false,
                    error: error.message
                };
                
                this.logPerformanceMetric(operation, metrics);
                throw error;
            }
        };
    }
    
    getCurrentMemoryUsage() {
        if ('memory' in performance) {
            return performance.memory.usedJSHeapSize;
        }
        return 0;
    }
    
    logPerformanceMetric(operation, metrics) {
        this.performanceMetrics.push({
            operation,
            ...metrics
        });
        
        // Keep only recent metrics
        if (this.performanceMetrics.length > 200) {
            this.performanceMetrics = this.performanceMetrics.slice(-100);
        }
        
        // Log slow operations
        if (metrics.duration > 100) {
            console.warn(`Slow operation detected: ${operation} took ${metrics.duration.toFixed(2)}ms`);
        }
        
        // Store in database for analysis
        if (window.clinicDB && window.clinicDB.performance) {
            try {
                window.clinicDB.performance.add({
                    operation,
                    duration: metrics.duration,
                    timestamp: metrics.timestamp,
                    details: JSON.stringify(metrics)
                });
            } catch (error) {
                // Ignore database errors for performance logging
            }
        }
    }
    
    // Database Query Optimization
    optimizeQuery(table, query) {
        const cacheKey = `query_${table}_${JSON.stringify(query)}`;
        const cached = this.getCache(cacheKey);
        
        if (cached) {
            console.log(`Query cache hit for ${table}`);
            return Promise.resolve(cached);
        }
        
        // Execute query and cache result
        return this.executeOptimizedQuery(table, query).then(result => {
            this.setCache(cacheKey, result, 60000); // Cache for 1 minute
            return result;
        });
    }
    
    async executeOptimizedQuery(table, query) {
        const startTime = performance.now();
        
        try {
            let result;
            
            // Use optimized queries based on indexes
            if (table === 'patients') {
                result = await this.optimizePatientQuery(query);
            } else if (table === 'visits') {
                result = await this.optimizeVisitQuery(query);
            } else {
                result = await window.clinicDB[table].toArray();
            }
            
            const duration = performance.now() - startTime;
            console.log(`Optimized ${table} query completed in ${duration.toFixed(2)}ms`);
            
            return result;
        } catch (error) {
            console.error(`Query optimization error for ${table}:`, error);
            throw error;
        }
    }
    
    async optimizePatientQuery(query) {
        if (query.childNumber) {
            // Use index for child number
            return await window.clinicDB.patients.where('childNumber').equals(query.childNumber).toArray();
        } else if (query.childName) {
            // Use index for child name
            return await window.clinicDB.patients.where('childName').startsWithIgnoreCase(query.childName).toArray();
        } else {
            // Full table scan with limit
            return await window.clinicDB.patients.orderBy('createdAt').reverse().limit(100).toArray();
        }
    }
    
    async optimizeVisitQuery(query) {
        if (query.patientId) {
            // Use compound index
            return await window.clinicDB.visits.where('[patientId+visitDate]').between(
                [query.patientId, new Date(0)],
                [query.patientId, new Date()]
            ).reverse().toArray();
        } else if (query.visitDate) {
            // Use date index
            return await window.clinicDB.visits.where('visitDate').equals(query.visitDate).toArray();
        } else {
            // Recent visits with limit
            return await window.clinicDB.visits.orderBy('visitDate').reverse().limit(50).toArray();
        }
    }
    
    // Batch Operations for Better Performance
    async batchOperation(operations, batchSize = 50) {
        const results = [];
        
        for (let i = 0; i < operations.length; i += batchSize) {
            const batch = operations.slice(i, i + batchSize);
            const batchResults = await Promise.all(batch);
            results.push(...batchResults);
            
            // Allow UI to update between batches
            await new Promise(resolve => setTimeout(resolve, 0));
        }
        
        return results;
    }
    
    // Virtual Scrolling for Large Lists
    setupVirtualScrolling(container, items, renderItem) {
        const itemHeight = 80; // Estimated item height
        const containerHeight = container.clientHeight;
        const visibleItems = Math.ceil(containerHeight / itemHeight) + 5; // Buffer
        
        let scrollTop = 0;
        let startIndex = 0;
        
        const updateVisibleItems = () => {
            startIndex = Math.floor(scrollTop / itemHeight);
            const endIndex = Math.min(startIndex + visibleItems, items.length);
            
            // Clear container
            container.innerHTML = '';
            
            // Create spacer for items above
            if (startIndex > 0) {
                const topSpacer = document.createElement('div');
                topSpacer.style.height = `${startIndex * itemHeight}px`;
                container.appendChild(topSpacer);
            }
            
            // Render visible items
            for (let i = startIndex; i < endIndex; i++) {
                const itemElement = renderItem(items[i], i);
                container.appendChild(itemElement);
            }
            
            // Create spacer for items below
            if (endIndex < items.length) {
                const bottomSpacer = document.createElement('div');
                bottomSpacer.style.height = `${(items.length - endIndex) * itemHeight}px`;
                container.appendChild(bottomSpacer);
            }
        };
        
        // Handle scroll events
        container.addEventListener('scroll', () => {
            scrollTop = container.scrollTop;
            requestAnimationFrame(updateVisibleItems);
        });
        
        // Initial render
        updateVisibleItems();
    }
    
    // Debounced Functions for Better Performance
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
    
    // Performance Monitoring
    logPerformanceMetric(operation, data) {
        const metric = {
            operation,
            timestamp: Date.now(),
            ...data
        };
        
        this.performanceMetrics.push(metric);
        
        // Log to console in development
        if (data.duration && data.duration > 50) {
            console.log(`Performance: ${operation} took ${data.duration.toFixed(2)}ms`);
        }
    }
    
    getPerformanceReport() {
        const report = {
            cacheStats: {
                hits: this.cacheHits,
                misses: this.cacheMisses,
                hitRate: this.cacheHits / (this.cacheHits + this.cacheMisses) * 100,
                size: this.cache.size
            },
            memoryUsage: this.getCurrentMemoryStats(),
            slowOperations: this.getSlowOperations(),
            averageResponseTimes: this.getAverageResponseTimes()
        };
        
        return report;
    }
    
    getCurrentMemoryStats() {
        if ('memory' in performance) {
            const mem = performance.memory;
            return {
                used: `${(mem.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
                total: `${(mem.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
                limit: `${(mem.jsHeapSizeLimit / 1024 / 1024).toFixed(2)}MB`
            };
        }
        return { message: 'Memory API not available' };
    }
    
    getSlowOperations() {
        return this.performanceMetrics
            .filter(metric => metric.duration && metric.duration > 100)
            .sort((a, b) => b.duration - a.duration)
            .slice(0, 10);
    }
    
    getAverageResponseTimes() {
        const operations = {};
        
        this.performanceMetrics.forEach(metric => {
            if (metric.duration) {
                if (!operations[metric.operation]) {
                    operations[metric.operation] = [];
                }
                operations[metric.operation].push(metric.duration);
            }
        });
        
        const averages = {};
        for (const [operation, times] of Object.entries(operations)) {
            const avg = times.reduce((sum, time) => sum + time, 0) / times.length;
            averages[operation] = {
                average: Math.round(avg * 100) / 100,
                count: times.length,
                min: Math.min(...times),
                max: Math.max(...times)
            };
        }
        
        return averages;
    }
    
    // Resource Preloading
    preloadCriticalResources() {
        // Preload critical data
        this.preloadRecentPatients();
        this.preloadRecentVisits();
    }
    
    async preloadRecentPatients() {
        try {
            if (!window.clinicDB || !window.clinicDB.db) {
                console.log('Database not ready for preloading patients');
                return;
            }
            
            const recentPatients = await window.clinicDB.db.patients
                .orderBy('createdAt')
                .reverse()
                .limit(20)
                .toArray();
            
            this.setCache('recentPatients', recentPatients, 120000); // Cache for 2 minutes
            console.log(`Preloaded ${recentPatients.length} recent patients`);
        } catch (error) {
            console.error('Error preloading patients:', error);
        }
    }
    
    async preloadRecentVisits() {
        try {
            if (!window.clinicDB || !window.clinicDB.db) {
                console.log('Database not ready for preloading visits');
                return;
            }
            
            const recentVisits = await window.clinicDB.db.visits
                .orderBy('visitDate')
                .reverse()
                .limit(30)
                .toArray();
            
            this.setCache('recentVisits', recentVisits, 120000); // Cache for 2 minutes
            console.log(`Preloaded ${recentVisits.length} recent visits`);
        } catch (error) {
            console.error('Error preloading visits:', error);
        }
    }
    
    // Optimized Data Loading
    async loadPatientsOptimized(limit = 50, offset = 0) {
        const cacheKey = `patients_${limit}_${offset}`;
        const cached = this.getCache(cacheKey);
        
        if (cached) {
            return cached;
        }
        
        const startTime = performance.now();
        
        try {
            const patients = await window.clinicDB.patients
                .orderBy('createdAt')
                .reverse()
                .offset(offset)
                .limit(limit)
                .toArray();
            
            const duration = performance.now() - startTime;
            this.logPerformanceMetric('loadPatients', { duration, count: patients.length });
            
            this.setCache(cacheKey, patients, 60000); // Cache for 1 minute
            
            return patients;
        } catch (error) {
            console.error('Error loading patients:', error);
            throw error;
        }
    }
    
    async loadVisitsOptimized(patientId, limit = 20) {
        const cacheKey = `visits_${patientId}_${limit}`;
        const cached = this.getCache(cacheKey);
        
        if (cached) {
            return cached;
        }
        
        const startTime = performance.now();
        
        try {
            const visits = await window.clinicDB.visits
                .where('patientId')
                .equals(patientId)
                .reverse()
                .sortBy('visitDate');
            
            const duration = performance.now() - startTime;
            this.logPerformanceMetric('loadVisits', { duration, count: visits.length });
            
            this.setCache(cacheKey, visits, 60000); // Cache for 1 minute
            
            return visits.slice(0, limit);
        } catch (error) {
            console.error('Error loading visits:', error);
            throw error;
        }
    }
    
    // Cache Invalidation
    invalidateCache(pattern) {
        const keysToDelete = [];
        
        for (const key of this.cache.keys()) {
            if (key.includes(pattern)) {
                keysToDelete.push(key);
            }
        }
        
        keysToDelete.forEach(key => this.cache.delete(key));
        
        console.log(`Invalidated ${keysToDelete.length} cache entries matching "${pattern}"`);
    }
    
    // Public API
    clearAllCaches() {
        this.cache.clear();
        
        if (window.smartSearch) {
            window.smartSearch.searchCache.clear();
        }
        
        console.log('All caches cleared');
    }
    
    getStats() {
        return {
            performance: this.getPerformanceReport(),
            cache: {
                size: this.cache.size,
                maxSize: this.maxCacheSize,
                hitRate: `${(this.cacheHits / (this.cacheHits + this.cacheMisses) * 100).toFixed(1)}%`
            },
            memory: this.getCurrentMemoryStats()
        };
    }
}

// Initialize performance manager safely after database is ready
function initializePerformanceManager() {
    if (!window.performanceManager) {
        try {
            window.performanceManager = new PerformanceManager();
            console.log('PerformanceManager initialized successfully');
        } catch (error) {
            console.error('Failed to initialize PerformanceManager:', error);
        }
    }
}

// Wait for database to be ready
window.addEventListener('databaseReady', initializePerformanceManager);

// Fallback: initialize after DOM is loaded if database is already ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.clinicDB) {
        initializePerformanceManager();
    }
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceManager;
}