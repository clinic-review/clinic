/**
 * Smart Search System for Clinic Management
 * Advanced search with fuzzy matching, suggestions, and performance optimization
 */

class SmartSearchSystem {
    constructor() {
        this.searchIndex = new Map();
        this.searchHistory = [];
        this.searchSuggestions = [];
        this.searchCache = new Map();
        this.maxCacheSize = 100;
        this.debounceTimer = null;
        this.minSearchLength = 2;
        
        // Search weights for different fields
        this.fieldWeights = {
            childName: 10,
            childNumber: 15,
            address: 5,
            complaint: 8,
            medication: 7,
            notes: 3
        };
        
        // Don't auto-initialize, wait for manual initialization
        console.log('SmartSearchSystem class loaded, waiting for manual initialization');
    }
    
    async initializeSearch() {
        try {
            console.log('Smart Search System initializing...');
            
            // Wait for database to be ready
            await this.waitForDatabase();
            
            // Build search index
            await this.buildSearchIndex();
            
            // Setup UI
            this.setupSearchUI();
            
            console.log('Smart Search System fully initialized');
            return true;
        } catch (error) {
            console.error('Failed to initialize smart search:', error);
            return false;
        }
    }
    
    async waitForDatabase() {
        let attempts = 0;
        const maxAttempts = 20; // 10 seconds max wait
        
        while (!window.clinicDB && attempts < maxAttempts) {
            console.log(`Waiting for database... attempt ${attempts + 1}`);
            await new Promise(resolve => setTimeout(resolve, 500));
            attempts++;
        }
        
        if (!window.clinicDB) {
            console.error('Database not available after waiting');
            throw new Error('Database not available');
        }
        
        console.log('Database is ready for smart search');
    }
    
    // Build optimized search index
    async buildSearchIndex() {
        try {
            console.log('Building search index...');
            
            // Check if database is ready
            if (!window.clinicDB) {
                console.warn('Database not ready, retrying in 1 second...');
                setTimeout(() => this.buildSearchIndex(), 1000);
                return;
            }
            
            const startTime = performance.now();
            this.searchIndex.clear();
            
            // Get all patients and visits with error handling
            let patients = [];
            let visits = [];
            
            try {
                patients = await window.clinicDB.patients.toArray() || [];
            } catch (error) {
                console.warn('Could not load patients for indexing:', error);
                patients = [];
            }
            
            try {
                visits = await window.clinicDB.visits.toArray() || [];
            } catch (error) {
                console.warn('Could not load visits for indexing:', error);
                visits = [];
            }
            
            // Index patients
            patients.forEach(patient => {
                this.indexPatient(patient);
            });
            
            // Index visits (without prescriptions for now to avoid async issues)
            visits.forEach(visit => {
                const visitId = `visit_${visit.id}`;
                
                // Index visit fields only
                this.addToIndex(visit.complaint, visitId, 'complaint', visit);
                this.addToIndex(visit.visitType, visitId, 'visitType', visit);
                this.addToIndex(visit.notes, visitId, 'notes', visit);
            });
            
            // Index prescriptions separately
            await this.indexAllPrescriptions();
            
            const endTime = performance.now();
            console.log(`Search index built in ${(endTime - startTime).toFixed(2)}ms`);
            console.log(`Indexed ${this.searchIndex.size} search terms`);
            
        } catch (error) {
            console.error('Error building search index:', error);
        }
    }
    
    indexPatient(patient) {
        const patientId = `patient_${patient.id}`;
        
        // Index searchable fields
        this.addToIndex(patient.childName, patientId, 'childName', patient);
        this.addToIndex(patient.childNumber?.toString(), patientId, 'childNumber', patient);
        this.addToIndex(patient.address, patientId, 'address', patient);
        this.addToIndex(patient.gender, patientId, 'gender', patient);
        this.addToIndex(patient.birthType, patientId, 'birthType', patient);
        this.addToIndex(patient.feedingType, patientId, 'feedingType', patient);
        this.addToIndex(patient.clinic, patientId, 'clinic', patient);
    }
    
    async indexVisitPrescriptions(visitId, searchVisitId, visit) {
        try {
            const prescriptions = await window.clinicDB.prescriptions
                .where('visitId')
                .equals(visitId)
                .toArray();
            
            prescriptions.forEach(prescription => {
                this.addToIndex(prescription.medicineName, searchVisitId, 'medication', visit);
                this.addToIndex(prescription.dosage, searchVisitId, 'dosage', visit);
                this.addToIndex(prescription.doseCount?.toString(), searchVisitId, 'frequency', visit);
                this.addToIndex(prescription.notes, searchVisitId, 'prescriptionNotes', visit);
            });
        } catch (error) {
            console.warn('Could not index prescriptions for visit:', visitId, error);
        }
    }
    
    async indexAllPrescriptions() {
        try {
            const prescriptions = await window.clinicDB.prescriptions.toArray() || [];
            
            prescriptions.forEach(prescription => {
                const visitId = `visit_${prescription.visitId}`;
                this.addToIndex(prescription.medicineName, visitId, 'medication', prescription);
                this.addToIndex(prescription.dosage, visitId, 'dosage', prescription);
                this.addToIndex(prescription.doseCount?.toString(), visitId, 'frequency', prescription);
                this.addToIndex(prescription.notes, visitId, 'prescriptionNotes', prescription);
            });
            
            console.log(`Indexed ${prescriptions.length} prescriptions`);
        } catch (error) {
            console.warn('Could not index prescriptions:', error);
        }
    }
    
    addToIndex(text, id, field, data) {
        if (!text || typeof text !== 'string' || !id || !field || !data) return;
        
        try {
            // Normalize text for better matching
            const normalizedText = this.normalizeText(text);
            const words = this.extractWords(normalizedText);
        
            words.forEach(word => {
                if (word.length >= this.minSearchLength) {
                    if (!this.searchIndex.has(word)) {
                        this.searchIndex.set(word, []);
                    }
                    
                    this.searchIndex.get(word).push({
                        id,
                        field,
                        data,
                        weight: this.fieldWeights[field] || 1,
                        originalText: text
                    });
                }
            });
            
            // Also index the full text for exact matches
            if (normalizedText.length >= this.minSearchLength) {
                if (!this.searchIndex.has(normalizedText)) {
                    this.searchIndex.set(normalizedText, []);
                }
                
                this.searchIndex.get(normalizedText).push({
                    id,
                    field,
                    data,
                    weight: (this.fieldWeights[field] || 1) * 2, // Higher weight for exact matches
                    originalText: text,
                    isExact: true
                });
            }
        } catch (error) {
            console.error('Error adding to search index:', error, { text, id, field });
        }
    }
    
    normalizeText(text) {
        return text
            .toLowerCase()
            .trim()
            .replace(/[^\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFFa-zA-Z0-9\s]/g, '') // Keep Arabic, English, numbers, spaces
            .replace(/\s+/g, ' '); // Normalize spaces
    }
    
    extractWords(text) {
        return text.split(/\s+/).filter(word => word.length > 0);
    }
    
    // Smart search with fuzzy matching and ranking
    async smartSearch(query, options = {}) {
        const startTime = performance.now();
        
        if (!query || query.length < this.minSearchLength) {
            return { results: [], suggestions: [], searchTime: 0 };
        }
        
        // Check cache first
        const cacheKey = `${query}_${JSON.stringify(options)}`;
        if (this.searchCache.has(cacheKey)) {
            const cached = this.searchCache.get(cacheKey);
            console.log(`Search cache hit for: "${query}"`);
            return cached;
        }
        
        const normalizedQuery = this.normalizeText(query);
        const queryWords = this.extractWords(normalizedQuery);
        
        const results = new Map();
        const suggestions = new Set();
        
        // Search for exact matches first
        this.searchExactMatches(normalizedQuery, results, suggestions);
        
        // Search for word matches
        queryWords.forEach(word => {
            this.searchWordMatches(word, results, suggestions);
            this.searchFuzzyMatches(word, results, suggestions);
        });
        
        // Convert results to array and sort by relevance
        const sortedResults = this.rankAndSortResults(Array.from(results.values()), query);
        
        // Generate search suggestions
        const searchSuggestions = this.generateSuggestions(Array.from(suggestions), query);
        
        const searchTime = performance.now() - startTime;
        
        const searchResult = {
            results: sortedResults.slice(0, options.limit || 50),
            suggestions: searchSuggestions.slice(0, 10),
            searchTime: Math.round(searchTime * 100) / 100,
            totalResults: sortedResults.length
        };
        
        // Cache the result
        this.cacheSearchResult(cacheKey, searchResult);
        
        // Add to search history
        this.addToSearchHistory(query);
        
        console.log(`Smart search for "${query}" completed in ${searchResult.searchTime}ms`);
        console.log(`Found ${searchResult.totalResults} results`);
        
        return searchResult;
    }
    
    searchExactMatches(query, results, suggestions) {
        if (this.searchIndex.has(query)) {
            this.searchIndex.get(query).forEach(item => {
                const key = item.id;
                if (!results.has(key)) {
                    results.set(key, {
                        ...item,
                        score: item.weight * 3, // Higher score for exact matches
                        matchType: 'exact',
                        matchedText: item.originalText
                    });
                } else {
                    results.get(key).score += item.weight * 3;
                }
                suggestions.add(item.originalText);
            });
        }
    }
    
    searchWordMatches(word, results, suggestions) {
        if (this.searchIndex.has(word)) {
            this.searchIndex.get(word).forEach(item => {
                const key = item.id;
                if (!results.has(key)) {
                    results.set(key, {
                        ...item,
                        score: item.weight * 2,
                        matchType: 'word',
                        matchedText: item.originalText
                    });
                } else {
                    results.get(key).score += item.weight * 2;
                }
                suggestions.add(item.originalText);
            });
        }
    }
    
    searchFuzzyMatches(word, results, suggestions) {
        // Search for partial matches
        for (const [indexedWord, items] of this.searchIndex) {
            if (indexedWord.includes(word) || word.includes(indexedWord)) {
                const similarity = this.calculateSimilarity(word, indexedWord);
                if (similarity > 0.6) { // 60% similarity threshold
                    items.forEach(item => {
                        const key = item.id;
                        const score = item.weight * similarity;
                        
                        if (!results.has(key)) {
                            results.set(key, {
                                ...item,
                                score,
                                matchType: 'fuzzy',
                                similarity,
                                matchedText: item.originalText
                            });
                        } else {
                            results.get(key).score += score;
                        }
                        suggestions.add(item.originalText);
                    });
                }
            }
        }
    }
    
    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }
    
    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }
    
    rankAndSortResults(results, query) {
        return results
            .sort((a, b) => {
                // Primary sort by score
                if (b.score !== a.score) {
                    return b.score - a.score;
                }
                
                // Secondary sort by match type
                const matchTypeOrder = { exact: 3, word: 2, fuzzy: 1 };
                const aOrder = matchTypeOrder[a.matchType] || 0;
                const bOrder = matchTypeOrder[b.matchType] || 0;
                
                if (bOrder !== aOrder) {
                    return bOrder - aOrder;
                }
                
                // Tertiary sort by field importance
                const fieldOrder = {
                    childNumber: 5,
                    childName: 4,
                    complaint: 3,
                    medication: 2,
                    address: 1
                };
                
                const aFieldOrder = fieldOrder[a.field] || 0;
                const bFieldOrder = fieldOrder[b.field] || 0;
                
                return bFieldOrder - aFieldOrder;
            });
    }
    
    generateSuggestions(suggestions, query) {
        const normalizedQuery = this.normalizeText(query);
        
        return Array.from(suggestions)
            .filter(suggestion => {
                const normalized = this.normalizeText(suggestion);
                return normalized.includes(normalizedQuery) || 
                       this.calculateSimilarity(normalized, normalizedQuery) > 0.7;
            })
            .sort((a, b) => {
                const aSimilarity = this.calculateSimilarity(this.normalizeText(a), normalizedQuery);
                const bSimilarity = this.calculateSimilarity(this.normalizeText(b), normalizedQuery);
                return bSimilarity - aSimilarity;
            });
    }
    
    cacheSearchResult(key, result) {
        // Implement LRU cache
        if (this.searchCache.size >= this.maxCacheSize) {
            const firstKey = this.searchCache.keys().next().value;
            this.searchCache.delete(firstKey);
        }
        
        this.searchCache.set(key, result);
    }
    
    addToSearchHistory(query) {
        // Remove if already exists
        this.searchHistory = this.searchHistory.filter(item => item.query !== query);
        
        // Add to beginning
        this.searchHistory.unshift({
            query,
            timestamp: Date.now(),
            count: (this.searchHistory.find(item => item.query === query)?.count || 0) + 1
        });
        
        // Keep only last 20 searches
        this.searchHistory = this.searchHistory.slice(0, 20);
        
        // Save to localStorage
        try {
            localStorage.setItem('searchHistory', JSON.stringify(this.searchHistory));
        } catch (error) {
            console.warn('Could not save search history:', error);
        }
    }
    
    getSearchHistory() {
        try {
            const saved = localStorage.getItem('searchHistory');
            if (saved) {
                this.searchHistory = JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Could not load search history:', error);
            this.searchHistory = [];
        }
        
        return this.searchHistory;
    }
    
    // Setup enhanced search UI
    setupSearchUI() {
        const searchInput = document.getElementById('search-query');
        if (!searchInput) return;
        
        // Create suggestions container
        this.createSuggestionsContainer();
        
        // Add enhanced event listeners
        searchInput.addEventListener('input', (e) => {
            this.handleSearchInput(e.target.value);
        });
        
        searchInput.addEventListener('focus', () => {
            this.showSearchHistory();
        });
        
        searchInput.addEventListener('keydown', (e) => {
            this.handleSearchKeydown(e);
        });
        
        // Click outside to hide suggestions
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.hideSuggestions();
            }
        });
    }
    
    createSuggestionsContainer() {
        const searchInput = document.getElementById('search-query');
        if (!searchInput) return;
        
        // Make search container relative
        const searchContainer = searchInput.closest('.relative') || searchInput.parentNode;
        searchContainer.classList.add('search-container');
        if (!searchContainer.classList.contains('relative')) {
            searchContainer.classList.add('relative');
        }
        
        // Create suggestions dropdown
        const suggestionsDiv = document.createElement('div');
        suggestionsDiv.id = 'search-suggestions';
        suggestionsDiv.className = 'absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto hidden';
        
        searchContainer.appendChild(suggestionsDiv);
    }
    
    handleSearchInput(query) {
        // Clear previous timer
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        
        // Debounce search
        this.debounceTimer = setTimeout(async () => {
            if (query.length >= this.minSearchLength) {
                await this.performSmartSearch(query);
            } else if (query.length === 0) {
                this.showSearchHistory();
            } else {
                this.hideSuggestions();
            }
        }, 150); // Reduced debounce time for better responsiveness
    }
    
    async performSmartSearch(query) {
        try {
            const searchResult = await this.smartSearch(query);
            
            // Update UI with results
            this.displaySearchResults(searchResult.results);
            
            // Show suggestions
            this.showSuggestions(searchResult.suggestions, query);
            
            // Update search stats
            this.updateSearchStats(searchResult);
            
        } catch (error) {
            console.error('Smart search error:', error);
            this.showSearchError('حدث خطأ في البحث');
        }
    }
    
    displaySearchResults(results) {
        const resultsContainer = document.getElementById('search-results');
        if (!resultsContainer) return;
        
        if (results.length === 0) {
            resultsContainer.innerHTML = `
                <div class="text-center py-12">
                    <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 20.4a7.962 7.962 0 01-5.657-2.109C5.687 17.5 5 16.933 5 16.172V4a2 2 0 012-2h8a2 2 0 012 2v12.172a1.086 1.086 0 01-.293.707z"></path>
                    </svg>
                    <p class="text-gray-500 text-lg font-medium">لا توجد نتائج مطابقة</p>
                    <p class="text-gray-400 text-sm mt-2">جرب كلمات مختلفة أو تحقق من الإملاء</p>
                </div>
            `;
            return;
        }
        
        // Group results by type
        const groupedResults = this.groupResultsByType(results);
        
        let html = '';
        
        // Display patients
        if (groupedResults.patients.length > 0) {
            html += this.renderPatientResults(groupedResults.patients);
        }
        
        // Display visits
        if (groupedResults.visits.length > 0) {
            html += this.renderVisitResults(groupedResults.visits);
        }
        
        resultsContainer.innerHTML = html;
        
        // Add click handlers
        this.attachResultClickHandlers();
    }
    
    groupResultsByType(results) {
        const grouped = {
            patients: [],
            visits: []
        };
        
        results.forEach(result => {
            if (result.id.startsWith('patient_')) {
                grouped.patients.push(result);
            } else if (result.id.startsWith('visit_')) {
                grouped.visits.push(result);
            }
        });
        
        return grouped;
    }
    
    renderPatientResults(patients) {
        const uniquePatients = this.deduplicateResults(patients);
        
        let html = `
            <div class="mb-6">
                <h3 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                    <svg class="w-5 h-5 ml-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                    </svg>
                    المرضى (${uniquePatients.length})
                </h3>
                <div class="grid gap-3">
        `;
        
        uniquePatients.forEach(result => {
            const patient = result.data;
            html += `
                <div class="bg-white p-4 rounded-lg border border-gray-200 hover:border-blue-300 transition-all duration-200 cursor-pointer search-result-card" data-type="patient" data-id="${patient.id}">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h4 class="font-bold text-lg text-gray-800">${this.highlightMatch(patient.childName, result.matchedText)}</h4>
                            <p class="text-gray-600 text-sm">رقم الطفل: ${patient.childNumber}</p>
                            <p class="text-gray-500 text-sm">${patient.address}</p>
                        </div>
                        <div class="text-left">
                            <span class="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                                مريض
                            </span>
                            <div class="text-xs text-gray-400 mt-1">
                                نقاط: ${Math.round(result.score)}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
        
        return html;
    }
    
    renderVisitResults(visits) {
        const uniqueVisits = this.deduplicateResults(visits);
        
        let html = `
            <div class="mb-6">
                <h3 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                    <svg class="w-5 h-5 ml-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
                    </svg>
                    الزيارات (${uniqueVisits.length})
                </h3>
                <div class="grid gap-3">
        `;
        
        uniqueVisits.forEach(result => {
            const visit = result.data;
            const visitDate = new Date(visit.visitDate).toLocaleDateString('ar-SA');
            
            html += `
                <div class="bg-white p-4 rounded-lg border border-gray-200 hover:border-green-300 transition-all duration-200 cursor-pointer search-result-card" data-type="visit" data-id="${visit.id}">
                    <div class="flex justify-between items-start">
                        <div class="flex-1">
                            <h4 class="font-bold text-lg text-gray-800">زيارة بتاريخ ${visitDate}</h4>
                            <p class="text-gray-600 text-sm">الشكوى: ${this.highlightMatch(visit.complaint, result.matchedText)}</p>
                            <p class="text-gray-500 text-sm">نوع الزيارة: ${visit.visitType}</p>
                            ${visit.prescriptions && visit.prescriptions.length > 0 ? 
                                `<p class="text-gray-500 text-sm">الأدوية: ${visit.prescriptions.length}</p>` : ''
                            }
                        </div>
                        <div class="text-left">
                            <span class="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">
                                زيارة
                            </span>
                            <div class="text-xs text-gray-400 mt-1">
                                نقاط: ${Math.round(result.score)}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
        
        return html;
    }
    
    deduplicateResults(results) {
        const seen = new Set();
        return results.filter(result => {
            const key = `${result.data.id}_${result.field}`;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }
    
    highlightMatch(text, matchedText) {
        if (!text || !matchedText) return text || '';
        
        const normalizedText = this.normalizeText(text);
        const normalizedMatch = this.normalizeText(matchedText);
        
        if (normalizedText.includes(normalizedMatch)) {
            const regex = new RegExp(`(${this.escapeRegex(matchedText)})`, 'gi');
            return text.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
        }
        
        return text;
    }
    
    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    
    showSuggestions(suggestions, query) {
        const suggestionsContainer = document.getElementById('search-suggestions');
        if (!suggestionsContainer) return;
        
        if (suggestions.length === 0) {
            suggestionsContainer.classList.add('hidden');
            return;
        }
        
        let html = `
            <div class="p-2">
                <div class="text-xs text-gray-500 font-medium mb-2 px-2">اقتراحات البحث:</div>
        `;
        
        suggestions.forEach((suggestion, index) => {
            html += `
                <div class="suggestion-item px-3 py-2 hover:bg-gray-50 cursor-pointer rounded text-sm font-medium text-gray-700 flex items-center" data-suggestion="${suggestion}">
                    <svg class="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                    ${this.highlightMatch(suggestion, query)}
                </div>
            `;
        });
        
        html += `</div>`;
        
        suggestionsContainer.innerHTML = html;
        suggestionsContainer.classList.remove('hidden');
        
        // Add click handlers for suggestions
        suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const suggestion = item.dataset.suggestion;
                document.getElementById('search-query').value = suggestion;
                this.performSmartSearch(suggestion);
                this.hideSuggestions();
            });
        });
    }
    
    showSearchHistory() {
        const history = this.getSearchHistory();
        if (history.length === 0) return;
        
        const suggestionsContainer = document.getElementById('search-suggestions');
        if (!suggestionsContainer) return;
        
        let html = `
            <div class="p-2">
                <div class="text-xs text-gray-500 font-medium mb-2 px-2 flex items-center justify-between">
                    <span>عمليات البحث السابقة:</span>
                    <button class="text-red-500 hover:text-red-700" onclick="window.smartSearch.clearSearchHistory()">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
        `;
        
        history.slice(0, 5).forEach(item => {
            html += `
                <div class="suggestion-item px-3 py-2 hover:bg-gray-50 cursor-pointer rounded text-sm font-medium text-gray-600 flex items-center justify-between" data-suggestion="${item.query}">
                    <div class="flex items-center">
                        <svg class="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        ${item.query}
                    </div>
                    <span class="text-xs text-gray-400">${item.count}×</span>
                </div>
            `;
        });
        
        html += `</div>`;
        
        suggestionsContainer.innerHTML = html;
        suggestionsContainer.classList.remove('hidden');
        
        // Add click handlers
        suggestionsContainer.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const suggestion = item.dataset.suggestion;
                document.getElementById('search-query').value = suggestion;
                this.performSmartSearch(suggestion);
                this.hideSuggestions();
            });
        });
    }
    
    hideSuggestions() {
        const suggestionsContainer = document.getElementById('search-suggestions');
        if (suggestionsContainer) {
            suggestionsContainer.classList.add('hidden');
        }
    }
    
    handleSearchKeydown(e) {
        const suggestionsContainer = document.getElementById('search-suggestions');
        if (!suggestionsContainer || suggestionsContainer.classList.contains('hidden')) return;
        
        const suggestions = suggestionsContainer.querySelectorAll('.suggestion-item');
        const currentActive = suggestionsContainer.querySelector('.suggestion-item.bg-blue-50');
        
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this.navigateSuggestions(suggestions, currentActive, 'down');
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.navigateSuggestions(suggestions, currentActive, 'up');
                break;
            case 'Enter':
                e.preventDefault();
                if (currentActive) {
                    currentActive.click();
                } else {
                    this.performSmartSearch(e.target.value);
                }
                break;
            case 'Escape':
                this.hideSuggestions();
                break;
        }
    }
    
    navigateSuggestions(suggestions, currentActive, direction) {
        // Remove current active
        if (currentActive) {
            currentActive.classList.remove('bg-blue-50');
        }
        
        let nextIndex = 0;
        
        if (currentActive) {
            const currentIndex = Array.from(suggestions).indexOf(currentActive);
            if (direction === 'down') {
                nextIndex = (currentIndex + 1) % suggestions.length;
            } else {
                nextIndex = currentIndex === 0 ? suggestions.length - 1 : currentIndex - 1;
            }
        }
        
        // Add active to next item
        if (suggestions[nextIndex]) {
            suggestions[nextIndex].classList.add('bg-blue-50');
            suggestions[nextIndex].scrollIntoView({ block: 'nearest' });
        }
    }
    
    updateSearchStats(searchResult) {
        const statsContainer = document.querySelector('.search-stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="text-xs text-gray-500">
                    ${searchResult.totalResults} نتيجة في ${searchResult.searchTime} مللي ثانية
                </div>
            `;
        }
    }
    
    showSearchError(message) {
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="text-center py-12">
                    <svg class="w-16 h-16 text-red-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                    </svg>
                    <p class="text-red-500 text-lg font-medium">${message}</p>
                </div>
            `;
        }
    }
    
    attachResultClickHandlers() {
        document.querySelectorAll('.search-result-card').forEach(card => {
            card.addEventListener('click', () => {
                const type = card.dataset.type;
                const id = parseInt(card.dataset.id);
                
                if (type === 'patient') {
                    this.openPatientForEdit(id);
                } else if (type === 'visit') {
                    this.openVisitForEdit(id);
                }
            });
        });
    }
    
    async openPatientForEdit(patientId) {
        try {
            const patient = await window.clinicDB.patients.get(patientId);
            if (patient && window.uiHandlers) {
                // Switch to patient management tab
                switchTab('patient-management');
                
                // Load patient for editing
                setTimeout(() => {
                    window.uiHandlers.editPatient(patient);
                }, 100);
            }
        } catch (error) {
            console.error('Error opening patient for edit:', error);
        }
    }
    
    async openVisitForEdit(visitId) {
        try {
            const visit = await window.clinicDB.visits.get(visitId);
            if (visit && window.uiHandlers) {
                // Switch to visit management tab
                switchTab('visit-management');
                
                // Load visit for editing
                setTimeout(() => {
                    window.uiHandlers.editVisit(visit);
                }, 100);
            }
        } catch (error) {
            console.error('Error opening visit for edit:', error);
        }
    }
    
    clearSearchHistory() {
        this.searchHistory = [];
        localStorage.removeItem('searchHistory');
        this.hideSuggestions();
        
        // Show confirmation
        if (window.uiHandlers) {
            window.uiHandlers.showNotification('تم مسح تاريخ البحث', 'success');
        }
    }
    
    // Public API methods
    async rebuildIndex() {
        await this.buildSearchIndex();
        
        // Clear cache
        this.searchCache.clear();
        
        console.log('Search index rebuilt');
    }
    
    getSearchStats() {
        return {
            indexSize: this.searchIndex.size,
            cacheSize: this.searchCache.size,
            historySize: this.searchHistory.length
        };
    }
}

// Smart search will be initialized manually from main HTML file

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SmartSearchSystem;
}