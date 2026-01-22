﻿// Money Manager App - Complete Solution
// Fixed: PDF, Payment Tracking, Group Integration, Transaction Types Simplified, Group Modal Issues

class MoneyManager {
    constructor() {
        this.init();
    }

    async init() {
        this.currentPersonId = null;
        this.currentGroupId = null;
        this.currentAction = null;
        
        this.updateCurrentDate();
        this.loadAllData();
        this.setupEventListeners();
        this.updateDashboard();
        this.loadPeople();
        this.loadGroups();
        this.loadTransactions();
        this.loadSalaryHistory();
        this.setupNavigation();
        
        this.showMessage('ऐप सफलतापूर्वक लोड हो गया!', 'success');
    }

    updateCurrentDate() {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        document.getElementById('currentDate').textContent = 
            now.toLocaleDateString('hi-IN', options);
    }

    loadAllData() {
        // Load all data from localStorage
        this.people = JSON.parse(localStorage.getItem('moneyApp_people')) || [];
        this.groups = JSON.parse(localStorage.getItem('moneyApp_groups')) || [];
        this.transactions = JSON.parse(localStorage.getItem('moneyApp_transactions')) || [];
        this.salary = JSON.parse(localStorage.getItem('moneyApp_salary')) || [];
        this.payments = JSON.parse(localStorage.getItem('moneyApp_payments')) || {};
        
        // Initialize payments for new people
        this.people.forEach(person => {
            if (!this.payments[person.id]) {
                this.payments[person.id] = [];
            }
        });
    }

    saveAllData() {
        localStorage.setItem('moneyApp_people', JSON.stringify(this.people));
        localStorage.setItem('moneyApp_groups', JSON.stringify(this.groups));
        localStorage.setItem('moneyApp_transactions', JSON.stringify(this.transactions));
        localStorage.setItem('moneyApp_salary', JSON.stringify(this.salary));
        localStorage.setItem('moneyApp_payments', JSON.stringify(this.payments));
    }

    // ========== PEOPLE MANAGEMENT ==========
    async addPerson(personData) {
        const person = {
            id: Date.now().toString(),
            name: personData.name,
            phone: personData.phone || '',
            address: personData.address || '',
            type: personData.type || 'both',
            balance: 0,
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
        
        this.people.push(person);
        this.payments[person.id] = [];
        this.saveAllData();
        
        // यदि प्रारंभिक राशि दी गई है
        if (personData.initialAmount && personData.initialAmount > 0) {
            const transactionType = personData.type === 'receive' ? 'receive' : 
                                   personData.type === 'give' ? 'give' : 'expense';
            
            await this.addTransaction({
                type: transactionType,
                personId: person.id,
                amount: parseFloat(personData.initialAmount),
                description: 'प्रारंभिक लेन-देन',
                date: new Date().toISOString().split('T')[0]
            });
        }
        
        await this.loadPeople();
        this.updatePersonSelect();
        this.showMessage(`${person.name} सफलतापूर्वक जोड़ा गया!`, 'success');
        return person;
    }

    calculatePersonBalance(personId) {
        let totalReceive = 0;
        let totalGive = 0;
        let totalExpense = 0;
        let totalPayment = 0;
        
        // Individual transactions
        this.transactions.forEach(t => {
            if (t.personId === personId) {
                if (t.type === 'receive') totalReceive += t.amount;
                else if (t.type === 'give') totalGive += t.amount;
                else if (t.type === 'expense') totalExpense += t.amount;
                else if (t.type === 'payment') totalPayment += t.amount;
            }
            
            // Group transactions where person is member
            if (t.groupId) {
                const group = this.groups.find(g => g.id === t.groupId);
                if (group && group.members.includes(personId)) {
                    if (t.splitDetails && t.splitDetails[personId]) {
                        const share = t.splitDetails[personId];
                        if (t.type === 'expense') totalExpense += share;
                    } else if (group.members.length > 0) {
                        const share = t.amount / group.members.length;
                        if (t.type === 'expense') totalExpense += share;
                    }
                }
            }
        });
        
        // Payments
        const personPayments = this.payments[personId] || [];
        personPayments.forEach(p => {
            totalPayment += p.amount;
        });
        
        const totalBalance = (totalReceive + totalPayment) - (totalGive + totalExpense);
        const remaining = totalBalance;
        
        return {
            totalReceive,
            totalGive,
            totalExpense,
            totalPayment,
            totalBalance,
            remaining,
            personPayments
        };
    }

    loadPeople() {
        const peopleList = document.getElementById('peopleList');
        peopleList.innerHTML = '';
        
        this.people.forEach(person => {
            const balance = this.calculatePersonBalance(person.id);
            const personElement = this.createPersonElement(person, balance);
            peopleList.appendChild(personElement);
        });
        
        this.updateDashboard();
    }

    createPersonElement(person, balance) {
        const div = document.createElement('div');
        div.className = 'person-item';
        div.dataset.id = person.id;
        
        const firstLetter = person.name.charAt(0).toUpperCase();
        const isPositive = balance.remaining > 0;
        
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
                <div style="width: 50px; height: 50px; border-radius: 50%; background: linear-gradient(135deg, #4a90e2, #50c878); 
                     display: flex; align-items: center; justify-content: center; color: white; font-size: 20px; font-weight: bold;">
                    ${firstLetter}
                </div>
                <div>
                    <div class="person-name">${person.name}</div>
                    ${person.phone ? `<div class="person-phone"><i class="fas fa-phone"></i> ${person.phone}</div>` : ''}
                    <div style="font-size: 12px; color: #666; margin-top: 5px;">
                        <span>लेना: ₹${balance.totalReceive.toFixed(2)}</span> | 
                        <span>देना: ₹${balance.totalGive.toFixed(2)}</span> |
                        <span>भुगतान: ₹${balance.totalPayment.toFixed(2)}</span>
                    </div>
                </div>
            </div>
            <div class="person-balance ${isPositive ? 'positive' : 'negative'}" 
                 style="font-size: 22px; font-weight: bold; min-width: 120px; text-align: right;">
                ${isPositive ? 'लेना: ' : 'देना: '}₹${Math.abs(balance.remaining).toFixed(2)}
            </div>
            <button onclick="moneyManager.showPersonDetails('${person.id}')" 
                    style="background: #4a90e2; color: white; border: none; padding: 8px 15px; border-radius: 8px; cursor: pointer;">
                <i class="fas fa-eye"></i>
            </button>
        `;
        
        return div;
    }

    // ========== GROUP MANAGEMENT ==========
    async addGroup(groupData) {
        const group = {
            id: Date.now().toString(),
            name: groupData.name,
            members: groupData.members || [],
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
        
        this.groups.push(group);
        this.saveAllData();
        
        await this.loadGroups();
        this.showMessage(`${group.name} ग्रुप सफलतापूर्वक बनाया गया!`, 'success');
        return group;
    }

    loadGroups() {
        const groupsList = document.getElementById('groupsList');
        groupsList.innerHTML = '';
        
        this.groups.forEach(group => {
            const groupElement = this.createGroupElement(group);
            groupsList.appendChild(groupElement);
        });
        
        this.updateAvailableMembers();
    }

    createGroupElement(group) {
        const div = document.createElement('div');
        div.className = 'group-item';
        div.dataset.id = group.id;
        
        const memberNames = group.members.map(memberId => {
            const person = this.people.find(p => p.id === memberId);
            return person ? person.name : 'Unknown';
        }).slice(0, 3).join(', ');
        
        const moreCount = group.members.length > 3 ? ` +${group.members.length - 3}` : '';
        
        div.innerHTML = `
            <div class="group-details" style="flex: 1;">
                <div class="group-name">${group.name}</div>
                <div class="group-members">
                    <i class="fas fa-users"></i> ${memberNames}${moreCount}
                </div>
                <div style="font-size: 14px; color: #666; margin-top: 5px;">
                    सदस्य: ${group.members.length} | 
                    लेन-देन: ${this.transactions.filter(t => t.groupId === group.id).length}
                </div>
            </div>
            <button onclick="moneyManager.viewGroupDetails('${group.id}')" 
                    style="background: #50c878; color: white; border: none; padding: 8px 15px; border-radius: 8px; cursor: pointer;">
                <i class="fas fa-eye"></i> देखें
            </button>
        `;
        
        return div;
    }

    // ========== TRANSACTION MANAGEMENT ==========
    async addTransaction(transactionData) {
        const transaction = {
            id: Date.now().toString(),
            type: transactionData.type,
            personId: transactionData.personId,
            groupId: transactionData.groupId,
            amount: parseFloat(transactionData.amount),
            description: transactionData.description || '',
            date: transactionData.date || new Date().toISOString().split('T')[0],
            splitDetails: transactionData.splitDetails || {},
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
        };
        
        // Handle group splits
        if (transaction.groupId && transaction.type === 'expense') {
            const group = this.groups.find(g => g.id === transaction.groupId);
            if (group && transactionData.splitType === 'equal') {
                const share = transaction.amount / group.members.length;
                transaction.splitDetails = {};
                group.members.forEach(memberId => {
                    transaction.splitDetails[memberId] = share;
                });
            }
        }
        
        this.transactions.push(transaction);
        this.saveAllData();
        
        await this.updateAllBalances();
        
        const actionText = this.getTransactionTypeText(transaction.type);
        this.showMessage(`${actionText} सफलतापूर्वक जोड़ा गया!`, 'success');
        
        // ग्रुप ट्रांजैक्शन के बाद विशेष हैंडलिंग
        if (transaction.groupId) {
            // ग्रुप विवरण अपडेट करें
            setTimeout(() => {
                this.viewGroupDetails(transaction.groupId);
            }, 500);
        }
        
        return transaction;
    }

    async addPayment(paymentData) {
        const payment = {
            id: Date.now().toString(),
            personId: paymentData.personId,
            amount: parseFloat(paymentData.amount),
            type: paymentData.type,
            date: paymentData.date || new Date().toISOString().split('T')[0],
            notes: paymentData.notes || '',
            createdAt: new Date().toISOString()
        };
        
        if (!this.payments[payment.personId]) {
            this.payments[payment.personId] = [];
        }
        
        this.payments[payment.personId].push(payment);
        this.saveAllData();
        
        // Also add as transaction for record
        await this.addTransaction({
            type: 'payment',
            personId: paymentData.personId,
            amount: paymentData.amount,
            description: `भुगतान - ${paymentData.notes || ''}`,
            date: paymentData.date
        });
        
        this.showMessage('भुगतान सफलतापूर्वक जोड़ा गया!', 'success');
        return payment;
    }

    async addSalary(salaryData) {
        const salary = {
            id: Date.now().toString(),
            amount: parseFloat(salaryData.amount),
            month: salaryData.month,
            year: salaryData.year,
            date: salaryData.date || new Date().toISOString().split('T')[0],
            notes: salaryData.notes || '',
            createdAt: new Date().toISOString()
        };
        
        this.salary.push(salary);
        this.saveAllData();
        
        // Add as transaction
        await this.addTransaction({
            type: 'salary',
            amount: salary.amount,
            description: `सैलरी - ${salary.month}/${salary.year} - ${salary.notes || ''}`,
            date: salary.date,
            personId: 'self'
        });
        
        this.showMessage('सैलरी सफलतापूर्वक जोड़ी गई!', 'success');
        this.loadSalaryHistory();
        return salary;
    }

    // ========== UI METHODS ==========
    showMessage(message, type = 'success') {
        const messageContainer = document.getElementById('messageContainer');
        const messageElement = document.getElementById('message');
        
        messageElement.className = `message ${type}`;
        messageElement.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 
                           type === 'error' ? 'exclamation-circle' : 
                           type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            ${message}
        `;
        
        messageContainer.style.display = 'block';
        
        setTimeout(() => {
            messageContainer.style.display = 'none';
        }, 3000);
    }

    updateDashboard() {
        // Calculate totals
        const totalSalary = this.salary.reduce((sum, s) => sum + s.amount, 0);
        
        let totalToReceive = 0;
        let totalToGive = 0;
        
        this.people.forEach(person => {
            const balance = this.calculatePersonBalance(person.id);
            if (balance.remaining > 0) {
                totalToReceive += balance.remaining;
            } else {
                totalToGive += Math.abs(balance.remaining);
            }
        });
        
        const netBalance = totalSalary + totalToReceive - totalToGive;
        
        // Update UI
        document.getElementById('totalSalary').textContent = `₹${totalSalary.toFixed(2)}`;
        document.getElementById('totalToReceive').textContent = `₹${totalToReceive.toFixed(2)}`;
        document.getElementById('totalToGive').textContent = `₹${totalToGive.toFixed(2)}`;
        document.getElementById('netBalance').textContent = `₹${netBalance.toFixed(2)}`;
        
        this.updateRecentTransactions();
    }

    updateRecentTransactions() {
        const recentList = document.getElementById('recentTransactionsList');
        recentList.innerHTML = '';
        
        const recentTransactions = [...this.transactions]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
        
        if (recentTransactions.length === 0) {
            recentList.innerHTML = '<div style="text-align: center; padding: 20px; color: #666;">कोई लेन-देन नहीं है</div>';
            return;
        }
        
        recentTransactions.forEach(t => {
            const person = this.people.find(p => p.id === t.personId);
            const group = t.groupId ? this.groups.find(g => g.id === t.groupId) : null;
            const name = group ? `${group.name} (ग्रुप)` : (person ? person.name : 'स्वयं');
            
            const typeIcon = this.getTransactionTypeIcon(t.type);
            const typeClass = this.getTransactionTypeClass(t.type);
            const typeText = this.getTransactionTypeText(t.type);
            
            const div = document.createElement('div');
            div.className = 'transaction-item';
            div.innerHTML = `
                <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
                    <div style="width: 40px; height: 40px; border-radius: 10px; background: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'}; 
                         display: flex; align-items: center; justify-content: center; color: white;">
                        <i class="fas fa-${typeIcon}"></i>
                    </div>
                    <div>
                        <div style="font-weight: bold;">${name}</div>
                        <div style="color: #666; font-size: 14px;">${t.description || 'कोई विवरण नहीं'}</div>
                        <div style="color: #888; font-size: 12px;">
                            <i class="far fa-calendar"></i> ${new Date(t.date).toLocaleDateString('hi-IN')}
                        </div>
                    </div>
                </div>
                <div style="font-size: 18px; font-weight: bold; color: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'};">
                    ${typeClass === 'positive' ? '+' : '-'}₹${t.amount.toFixed(2)}
                </div>
            `;
            recentList.appendChild(div);
        });
    }

    loadTransactions(filter = 'all') {
        const transactionsList = document.getElementById('transactionsList');
        transactionsList.innerHTML = '';
        
        let filteredTransactions = this.transactions;
        
        if (filter !== 'all') {
            filteredTransactions = this.transactions.filter(t => t.type === filter);
        }
        
        // Apply month filter
        const monthFilter = document.getElementById('monthFilter').value;
        if (monthFilter) {
            const [year, month] = monthFilter.split('-');
            filteredTransactions = filteredTransactions.filter(t => {
                const tDate = new Date(t.date);
                return tDate.getFullYear() == year && (tDate.getMonth() + 1) == month;
            });
        }
        
        // Sort by date
        filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        if (filteredTransactions.length === 0) {
            transactionsList.innerHTML = '<div style="text-align: center; padding: 30px; color: #666;">कोई लेन-देन नहीं मिला</div>';
            return;
        }
        
        filteredTransactions.forEach(transaction => {
            const transactionElement = this.createTransactionElement(transaction);
            transactionsList.appendChild(transactionElement);
        });
    }

    createTransactionElement(transaction) {
        const div = document.createElement('div');
        div.className = 'transaction-item';
        
        const person = this.people.find(p => p.id === transaction.personId);
        const group = transaction.groupId ? this.groups.find(g => g.id === transaction.groupId) : null;
        const name = group ? `${group.name} (ग्रुप)` : (person ? person.name : 'स्वयं');
        
        const typeIcon = this.getTransactionTypeIcon(transaction.type);
        const typeClass = this.getTransactionTypeClass(transaction.type);
        const typeText = this.getTransactionTypeText(transaction.type);
        
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
                <div style="width: 50px; height: 50px; border-radius: 10px; background: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'}; 
                     display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">
                    <i class="fas fa-${typeIcon}"></i>
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                        <div style="font-weight: bold; font-size: 16px;">${name}</div>
                        <div style="font-size: 12px; color: #666; background: #f8f9fa; padding: 3px 8px; border-radius: 10px;">
                            ${typeText}
                        </div>
                    </div>
                    <div style="color: #666; margin-bottom: 5px;">${transaction.description || 'कोई विवरण नहीं'}</div>
                    <div style="color: #888; font-size: 13px;">
                        <i class="far fa-calendar"></i> ${new Date(transaction.date).toLocaleDateString('hi-IN')}
                    </div>
                </div>
            </div>
            <div style="font-size: 22px; font-weight: bold; color: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'}; min-width: 120px; text-align: right;">
                ${typeClass === 'positive' ? '+' : '-'}₹${transaction.amount.toFixed(2)}
            </div>
        `;
        
        return div;
    }

    // ========== MODAL METHODS ==========
    showAddPersonModal() {
        document.getElementById('personForm').reset();
        // Reset person type to default
        document.getElementById('personType').value = 'both';
        document.getElementById('initialAmount').placeholder = '0';
        document.getElementById('addPersonModal').style.display = 'flex';
    }

    showAddGroupModal() {
        this.updateAvailableMembers();
        document.getElementById('groupForm').reset();
        document.getElementById('addGroupModal').style.display = 'flex';
    }

    showAddTransactionModal() {
        document.getElementById('transactionForm').reset();
        document.getElementById('transactionDate').value = new Date().toISOString().split('T')[0];
        this.updateTransactionForm();
        document.getElementById('addTransactionModal').style.display = 'flex';
    }

    showAddPaymentModal() {
        if (!this.currentPersonId) {
            this.showMessage('कृपया पहले एक व्यक्ति चुनें!', 'error');
            return;
        }
        
        const person = this.people.find(p => p.id === this.currentPersonId);
        if (!person) return;
        
        const balance = this.calculatePersonBalance(this.currentPersonId);
        const remaining = Math.abs(balance.remaining);
        
        document.getElementById('paymentForm').reset();
        document.getElementById('paymentForPersonId').value = this.currentPersonId;
        document.getElementById('paymentDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('paymentAmount').value = remaining;
        document.getElementById('paymentNotes').value = `${person.name} का भुगतान`;
        
        document.getElementById('addPaymentModal').style.display = 'flex';
        this.closeModal('personDetailsModal');
    }

    showAddPaymentForCurrent() {
        if (this.currentPersonId) {
            this.closeModal('paymentTrackingModal');
            setTimeout(() => {
                this.showAddPaymentModal();
            }, 300);
        }
    }

    showAddSalaryModal() {
        const now = new Date();
        const months = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 
                       'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
        
        document.getElementById('salaryForm').reset();
        document.getElementById('salaryMonth').value = months[now.getMonth()];
        document.getElementById('salaryYear').value = now.getFullYear();
        document.getElementById('salaryDate').value = new Date().toISOString().split('T')[0];
        
        document.getElementById('addSalaryModal').style.display = 'flex';
    }

    showPersonDetails(personId) {
        this.currentPersonId = personId;
        const person = this.people.find(p => p.id === personId);
        if (!person) return;
        
        const balance = this.calculatePersonBalance(personId);
        const isPositive = balance.remaining > 0;
        
        let transactionDetails = '';
        const personTransactions = this.transactions
            .filter(t => t.personId === personId || (t.groupId && this.getGroupMembers(t.groupId)?.includes(personId)))
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 10);
        
        personTransactions.forEach(t => {
            let amount = t.amount;
            let typeText = this.getTransactionTypeText(t.type);
            let typeClass = this.getTransactionTypeClass(t.type);
            
            if (t.groupId) {
                const group = this.groups.find(g => g.id === t.groupId);
                amount = t.splitDetails?.[personId] || (t.amount / (group?.members.length || 1));
                typeText += ` [${group?.name}]`;
            }
            
            transactionDetails += `
                <div style="padding: 10px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <div style="font-weight: bold;">${typeText}</div>
                        <div style="color: #666; font-size: 14px;">${t.description || 'कोई विवरण नहीं'}</div>
                        <div style="color: #888; font-size: 12px;">${new Date(t.date).toLocaleDateString('hi-IN')}</div>
                    </div>
                    <div style="color: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'}; font-weight: bold;">
                        ${typeClass === 'positive' ? '+' : '-'}₹${amount.toFixed(2)}
                    </div>
                </div>
            `;
        });
        
        const content = `
            <h3 style="color: #2c3e50; margin-bottom: 20px; display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-user"></i> ${person.name}
            </h3>
            
            <div style="background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); padding: 20px; border-radius: 15px; margin-bottom: 20px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <div style="font-size: 14px; color: #666; margin-bottom: 5px;">कुल बैलेंस</div>
                    <div style="font-size: 36px; font-weight: bold; color: ${isPositive ? '#27ae60' : '#e74c3c'}">
                        ${isPositive ? '+' : '-'}₹${Math.abs(balance.remaining).toFixed(2)}
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div style="background: white; padding: 12px; border-radius: 10px;">
                        <div style="font-size: 12px; color: #666;">कुल लेना</div>
                        <div style="font-size: 18px; font-weight: bold; color: #27ae60;">₹${balance.totalReceive.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 10px;">
                        <div style="font-size: 12px; color: #666;">कुल देना</div>
                        <div style="font-size: 18px; font-weight: bold; color: #e74c3c;">₹${balance.totalGive.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 10px;">
                        <div style="font-size: 12px; color: #666;">कुल खर्चा</div>
                        <div style="font-size: 18px; font-weight: bold; color: #e74c3c;">₹${balance.totalExpense.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 12px; border-radius: 10px;">
                        <div style="font-size: 12px; color: #666;">भुगतान हुआ</div>
                        <div style="font-size: 18px; font-weight: bold; color: #27ae60;">₹${balance.totalPayment.toFixed(2)}</div>
                    </div>
                </div>
            </div>
            
            <h4 style="color: #2c3e50; margin: 20px 0 10px; display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-history"></i> हाल के लेन-देन
            </h4>
            <div style="max-height: 300px; overflow-y: auto;">
                ${transactionDetails || '<div style="text-align: center; padding: 20px; color: #666;">कोई लेन-देन नहीं है</div>'}
            </div>
            
            <h4 style="color: #2c3e50; margin: 20px 0 10px; display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-rupee-sign"></i> भुगतान इतिहास
            </h4>
            <div style="max-height: 200px; overflow-y: auto;">
                ${balance.personPayments.map(p => `
                    <div style="padding: 10px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: bold;">${p.type === 'full' ? 'पूरा भुगतान' : p.type === 'partial' ? 'आंशिक भुगतान' : 'किश्त'}</div>
                            <div style="color: #666; font-size: 14px;">${p.notes || 'कोई टिप्पणी नहीं'}</div>
                            <div style="color: #888; font-size: 12px;">${new Date(p.date).toLocaleDateString('hi-IN')}</div>
                        </div>
                        <div style="color: #27ae60; font-weight: bold;">+₹${p.amount.toFixed(2)}</div>
                    </div>
                `).join('') || '<div style="text-align: center; padding: 20px; color: #666;">कोई भुगतान नहीं है</div>'}
            </div>
        `;
        
        document.getElementById('personDetailsContent').innerHTML = content;
        document.getElementById('personDetailsModal').style.display = 'flex';
    }

    showPaymentTracking(personId) {
        this.currentPersonId = personId;
        const person = this.people.find(p => p.id === personId);
        if (!person) return;
        
        document.getElementById('paymentTrackingTitle').innerHTML = `
            <i class="fas fa-rupee-sign"></i> ${person.name} - भुगतान ट्रैकिंग
        `;
        
        const balance = this.calculatePersonBalance(personId);
        
        const content = `
            <div style="margin-bottom: 20px;">
                <h4 style="color: #2c3e50; margin-bottom: 10px;">भुगतान रिकॉर्ड:</h4>
                <div style="max-height: 300px; overflow-y: auto;">
                    ${balance.personPayments.map(p => `
                        <div style="padding: 12px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <div style="font-weight: bold;">${new Date(p.date).toLocaleDateString('hi-IN')}</div>
                                <div style="color: #666; font-size: 14px;">${p.notes || 'कोई टिप्पणी नहीं'}</div>
                                <div style="color: #888; font-size: 12px; background: #f8f9fa; padding: 2px 8px; border-radius: 10px; display: inline-block;">
                                    ${p.type === 'full' ? 'पूरा भुगतान' : p.type === 'partial' ? 'आंशिक भुगतान' : 'किश्त'}
                                </div>
                            </div>
                            <div style="color: #27ae60; font-weight: bold; font-size: 18px;">+₹${p.amount.toFixed(2)}</div>
                        </div>
                    `).join('') || '<div style="text-align: center; padding: 20px; color: #666;">कोई भुगतान नहीं है</div>'}
                </div>
            </div>
        `;
        
        document.getElementById('paymentTrackingContent').innerHTML = content;
        document.getElementById('totalPaymentAmount').textContent = `₹${(balance.totalReceive + balance.totalPayment).toFixed(2)}`;
        document.getElementById('totalPaidAmount').textContent = `₹${balance.totalPayment.toFixed(2)}`;
        document.getElementById('remainingAmount').textContent = `₹${Math.abs(balance.remaining).toFixed(2)}`;
        
        document.getElementById('paymentTrackingModal').style.display = 'flex';
    }

    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    // ========== UTILITY METHODS ==========
    updateTransactionForm() {
        const personSelect = document.getElementById('transactionPerson');
        personSelect.innerHTML = '<option value="">व्यक्ति/ग्रुप चुनें</option>';
        
        // Add people
        this.people.forEach(person => {
            const option = document.createElement('option');
            option.value = person.id;
            option.textContent = person.name;
            personSelect.appendChild(option);
        });
        
        // Add groups
        this.groups.forEach(group => {
            const option = document.createElement('option');
            option.value = `group_${group.id}`;
            option.textContent = `${group.name} (ग्रुप)`;
            personSelect.appendChild(option);
        });
        
        // Add self for salary
        const selfOption = document.createElement('option');
        selfOption.value = 'self';
        selfOption.textContent = 'स्वयं (सैलरी)';
        personSelect.appendChild(selfOption);
    }

    updatePersonSelect() {
        const personSelect = document.getElementById('personSelect');
        if (!personSelect) return;
        
        personSelect.innerHTML = '<option value="">चुनें...</option>';
        this.people.forEach(person => {
            const option = document.createElement('option');
            option.value = person.id;
            option.textContent = person.name;
            personSelect.appendChild(option);
        });
    }

    updateAvailableMembers() {
        const availableMembers = document.getElementById('availableMembers');
        availableMembers.innerHTML = '';
        
        this.people.forEach(person => {
            const div = document.createElement('div');
            div.className = 'member-checkbox';
            div.innerHTML = `
                <input type="checkbox" id="member_${person.id}" value="${person.id}">
                <label for="member_${person.id}">${person.name}</label>
            `;
            availableMembers.appendChild(div);
        });
    }

    getGroupMembers(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        return group ? group.members : [];
    }

    getTransactionTypeIcon(type) {
        switch(type) {
            case 'receive': return 'download';
            case 'give': return 'upload';
            case 'expense': return 'shopping-cart';
            case 'payment': return 'rupee-sign';
            case 'salary': return 'wallet';
            default: return 'exchange-alt';
        }
    }

    getTransactionTypeClass(type) {
        switch(type) {
            case 'receive':
            case 'payment':
            case 'salary':
                return 'positive';
            case 'give':
            case 'expense':
                return 'negative';
            default: return 'neutral';
        }
    }

    getTransactionTypeText(type) {
        switch(type) {
            case 'receive': return 'मुझे लेना है (उधार)';
            case 'give': return 'मुझे देना है (उधार)';
            case 'expense': return 'मेरा खर्चा';
            case 'payment': return 'भुगतान मिला';
            case 'salary': return 'मेरी सैलरी';
            default: return 'लेन-देन';
        }
    }

    // ========== GROUP MODAL METHODS ==========
    closeAllGroupModals() {
        const existingModals = document.querySelectorAll('.group-details-modal');
        existingModals.forEach(modal => {
            if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
            }
        });
    }

    viewGroupDetails(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;
        
        // पहले से कोई मोडल खुला हो तो बंद करें
        this.closeAllGroupModals();
        
        let content = `
            <h3 style="color: #2c3e50; margin-bottom: 20px;">${group.name}</h3>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                <h4 style="color: #2c3e50; margin-bottom: 15px;">सदस्य:</h4>
                <div style="display: flex; flex-wrap: wrap; gap: 10px;">
        `;
        
        group.members.forEach(memberId => {
            const person = this.people.find(p => p.id === memberId);
            if (person) {
                content += `
                    <div style="background: white; padding: 10px 15px; border-radius: 8px; display: flex; align-items: center; gap: 10px;">
                        <div style="width: 30px; height: 30px; border-radius: 50%; background: #4a90e2; 
                             display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">
                            ${person.name.charAt(0).toUpperCase()}
                        </div>
                        <div>${person.name}</div>
                    </div>
                `;
            }
        });
        
        content += `
                </div>
            </div>
            
            <h4 style="color: #2c3e50; margin-bottom: 15px;">ग्रुप लेन-देन:</h4>
        `;
        
        const groupTransactions = this.transactions.filter(t => t.groupId === groupId);
        if (groupTransactions.length === 0) {
            content += '<div style="text-align: center; padding: 20px; color: #666;">कोई लेन-देन नहीं है</div>';
        } else {
            groupTransactions.forEach(t => {
                content += `
                    <div style="padding: 15px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: bold;">${t.description || 'कोई विवरण नहीं'}</div>
                            <div style="color: #666; font-size: 14px; margin-top: 5px;">
                                ${new Date(t.date).toLocaleDateString('hi-IN')}
                            </div>
                        </div>
                        <div style="font-weight: bold; color: ${t.type === 'expense' ? '#e74c3c' : '#27ae60'};">
                            ${t.type === 'expense' ? '-' : '+'}₹${t.amount.toFixed(2)}
                        </div>
                    </div>
                `;
            });
        }
        
        // Create a modal-like display
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.7);
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        `;
        modal.className = 'group-details-modal';
        
        modal.innerHTML = `
            <div style="background: white; padding: 30px; border-radius: 15px; width: 90%; max-width: 600px; max-height: 80vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="color: #2c3e50; margin: 0;">${group.name} - विवरण</h3>
                    <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                            style="background: none; border: none; font-size: 24px; color: #666; cursor: pointer;">
                        &times;
                    </button>
                </div>
                ${content}
                <div style="margin-top: 20px; text-align: center;">
                    <button onclick="moneyManager.addGroupTransaction('${groupId}')" 
                            style="background: linear-gradient(135deg, #4a90e2, #50c878); color: white; 
                                   border: none; padding: 12px 25px; border-radius: 8px; cursor: pointer; font-weight: bold;">
                        <i class="fas fa-plus"></i> नया लेन-देन जोड़ें
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    addGroupTransaction(groupId) {
        // पहले ग्रुप मोडल को बंद करें
        this.closeAllGroupModals();
        
        // थोड़ा देर से नया मोडल खोलें ताकि DOM अपडेट हो जाए
        setTimeout(() => {
            document.getElementById('transactionPerson').value = `group_${groupId}`;
            document.getElementById('transactionType').value = 'expense';
            this.showAddTransactionModal();
            
            // ट्रांजैक्शन मोडल को फ्रंट में लाएं
            const transactionModal = document.getElementById('addTransactionModal');
            if (transactionModal) {
                transactionModal.style.zIndex = '1001';
                transactionModal.style.display = 'flex';
            }
        }, 50);
    }

    updatePersonType() {
        const personType = document.getElementById('personType')?.value;
        const initialAmountField = document.getElementById('initialAmount');
        
        if (personType && initialAmountField) {
            if (personType === 'receive') {
                initialAmountField.placeholder = 'मुझे इनसे कितना लेना है?';
            } else if (personType === 'give') {
                initialAmountField.placeholder = 'मुझे इन्हें कितना देना है?';
            } else {
                initialAmountField.placeholder = '0';
            }
        }
    }

    // ========== PDF GENERATION (FIXED) ==========
    async generatePersonPDF() {
        if (!this.currentPersonId) return;
        
        const person = this.people.find(p => p.id === this.currentPersonId);
        if (!person) return;
        
        const balance = this.calculatePersonBalance(this.currentPersonId);
        const isPositive = balance.remaining > 0;
        
        // Create HTML content for PDF
        let htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${person.name} का बिल</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .title { font-size: 24px; color: #2c3e50; margin-bottom: 5px; }
                    .subtitle { color: #666; margin-bottom: 20px; }
                    .person-info { margin-bottom: 30px; padding: 20px; background: #f8f9fa; border-radius: 10px; }
                    .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 30px; }
                    .summary-item { padding: 15px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                    .summary-label { font-size: 14px; color: #666; margin-bottom: 5px; }
                    .summary-value { font-size: 20px; font-weight: bold; }
                    .positive { color: #27ae60; }
                    .negative { color: #e74c3c; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                    th { background: #4a90e2; color: white; padding: 12px; text-align: left; }
                    td { padding: 10px; border-bottom: 1px solid #ddd; }
                    .footer { text-align: center; margin-top: 40px; color: #888; font-size: 12px; }
                    .watermark { opacity: 0.1; font-size: 60px; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); }
                </style>
            </head>
            <body>
                <div class="watermark">@harihar.मंडा</div>
                
                <div class="header">
                    <h1 class="title">अपना काम अपना रुपया</h1>
                    <div class="subtitle">श्री जसनाथाएं नमः</div>
                </div>
                
                <div class="person-info">
                    <h2>${person.name}</h2>
                    <div>तारीख: ${new Date().toLocaleDateString('hi-IN')}</div>
                    ${person.phone ? `<div>फोन: ${person.phone}</div>` : ''}
                    ${person.address ? `<div>पता: ${person.address}</div>` : ''}
                </div>
                
                <div class="summary">
                    <div class="summary-item">
                        <div class="summary-label">कुल लेना</div>
                        <div class="summary-value positive">₹${balance.totalReceive.toFixed(2)}</div>
                    </div>
                    <div class="summary-item">
                        <div class="summary-label">कुल देना</div>
                        <div class="summary-value negative">₹${balance.totalGive.toFixed(2)}</div>
                    </div>
                    <div class="summary-item">
                        <div class="summary-label">कुल खर्चा</div>
                        <div class="summary-value negative">₹${balance.totalExpense.toFixed(2)}</div>
                    </div>
                    <div class="summary-item">
                        <div class="summary-label">भुगतान हुआ</div>
                        <div class="summary-value positive">₹${balance.totalPayment.toFixed(2)}</div>
                    </div>
                </div>
                
                <div style="text-align: center; margin: 30px 0; padding: 20px; background: ${isPositive ? '#d4edda' : '#f8d7da'}; 
                     border-radius: 10px; border-left: 5px solid ${isPositive ? '#27ae60' : '#e74c3c'};">
                    <div style="font-size: 14px; color: #666;">बाकी राशि</div>
                    <div style="font-size: 36px; font-weight: bold; color: ${isPositive ? '#27ae60' : '#e74c3c'}">
                        ${isPositive ? 'लेना: ' : 'देना: '}₹${Math.abs(balance.remaining).toFixed(2)}
                    </div>
                </div>
                
                <h3>लेन-देन विवरण</h3>
                <table>
                    <thead>
                        <tr>
                            <th>तारीख</th>
                            <th>प्रकार</th>
                            <th>विवरण</th>
                            <th>राशि</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        // Add transactions
        const personTransactions = this.transactions
            .filter(t => t.personId === this.currentPersonId || 
                    (t.groupId && this.getGroupMembers(t.groupId)?.includes(this.currentPersonId)))
            .sort((a, b) => new Date(a.date) - new Date(b.date));
        
        personTransactions.forEach(t => {
            let amount = t.amount;
            let typeText = this.getTransactionTypeText(t.type);
            let typeClass = this.getTransactionTypeClass(t.type);
            
            if (t.groupId) {
                const group = this.groups.find(g => g.id === t.groupId);
                amount = t.splitDetails?.[this.currentPersonId] || (t.amount / (group?.members.length || 1));
                typeText += ` [${group?.name}]`;
            }
            
            htmlContent += `
                <tr>
                    <td>${new Date(t.date).toLocaleDateString('hi-IN')}</td>
                    <td>${typeText}</td>
                    <td>${t.description || '-'}</td>
                    <td style="color: ${typeClass === 'positive' ? '#27ae60' : '#e74c3c'}; font-weight: bold;">
                        ${typeClass === 'positive' ? '+' : '-'}₹${amount.toFixed(2)}
                    </td>
                </tr>
            `;
        });
        
        htmlContent += `
                    </tbody>
                </table>
                
                <h3>भुगतान विवरण</h3>
                <table>
                    <thead>
                        <tr>
                            <th>तारीख</th>
                            <th>प्रकार</th>
                            <th>टिप्पणी</th>
                            <th>राशि</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        // Add payments
        balance.personPayments.forEach(p => {
            htmlContent += `
                <tr>
                    <td>${new Date(p.date).toLocaleDateString('hi-IN')}</td>
                    <td>${p.type === 'full' ? 'पूरा' : p.type === 'partial' ? 'आंशिक' : 'किश्त'}</td>
                    <td>${p.notes || '-'}</td>
                    <td style="color: #27ae60; font-weight: bold;">+₹${p.amount.toFixed(2)}</td>
                </tr>
            `;
        });
        
        htmlContent += `
                    </tbody>
                </table>
                
                <div class="footer">
                    <div>@harihar.मंडा</div>
                    <div>यह बिल ${new Date().toLocaleDateString('hi-IN')} को जनरेट किया गया</div>
                    <div>अपना काम अपना रुपया - हरिहर मंडा</div>
                </div>
            </body>
            </html>
        `;
        
        // Open in new window for printing
        const printWindow = window.open('', '_blank');
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            this.showMessage('बिल तैयार है! प्रिंट डायलॉग खुल गया है।', 'success');
        }, 500);
    }

    async generateMonthlyReport() {
        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();
        const monthNames = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
                          'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
        
        let htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>मासिक रिपोर्ट - ${month}/${year}</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .title { font-size: 24px; color: #2c3e50; margin-bottom: 5px; }
                    .subtitle { color: #666; margin-bottom: 20px; }
                    .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 30px; }
                    .summary-card { padding: 20px; background: white; border-radius: 10px; box-shadow: 0 3px 15px rgba(0,0,0,0.1); text-align: center; }
                    .summary-label { font-size: 14px; color: #666; margin-bottom: 10px; }
                    .summary-value { font-size: 24px; font-weight: bold; }
                    .positive { color: #27ae60; }
                    .negative { color: #e74c3c; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                    th { background: #4a90e2; color: white; padding: 12px; text-align: left; }
                    td { padding: 10px; border-bottom: 1px solid #ddd; }
                    .footer { text-align: center; margin-top: 40px; color: #888; font-size: 12px; }
                    .watermark { opacity: 0.1; font-size: 60px; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); }
                </style>
            </head>
            <body>
                <div class="watermark">@harihar.मंडा</div>
                
                <div class="header">
                    <h1 class="title">अपना काम अपना रुपया</h1>
                    <div class="subtitle">मासिक रिपोर्ट - ${monthNames[month-1]} ${year}</div>
                    <div>श्री जसनाथाएं नमः</div>
                </div>
        `;
        
        // Calculate monthly totals
        const monthTransactions = this.transactions.filter(t => {
            const tDate = new Date(t.date);
            return tDate.getMonth() + 1 === month && tDate.getFullYear() === year;
        });
        
        let totalSalary = 0;
        let totalReceive = 0;
        let totalGive = 0;
        let totalExpense = 0;
        let totalPayment = 0;
        
        monthTransactions.forEach(t => {
            if (t.type === 'salary') totalSalary += t.amount;
            else if (t.type === 'receive') totalReceive += t.amount;
            else if (t.type === 'give') totalGive += t.amount;
            else if (t.type === 'expense') totalExpense += t.amount;
            else if (t.type === 'payment') totalPayment += t.amount;
        });
        
        // Also add salary from salary records
        this.salary.forEach(s => {
            const sDate = new Date(s.date);
            if (sDate.getMonth() + 1 === month && sDate.getFullYear() === year) {
                totalSalary += s.amount;
            }
        });
        
        const netBalance = totalSalary + totalReceive + totalPayment - totalGive - totalExpense;
        
        htmlContent += `
            <div class="summary">
                <div class="summary-card" style="background: linear-gradient(135deg, #00b09b, #96c93d); color: white;">
                    <div class="summary-label">कुल सैलरी</div>
                    <div class="summary-value">₹${totalSalary.toFixed(2)}</div>
                </div>
                <div class="summary-card" style="background: linear-gradient(135deg, #667eea, #764ba2); color: white;">
                    <div class="summary-label">कुल लेना</div>
                    <div class="summary-value">₹${totalReceive.toFixed(2)}</div>
                </div>
                <div class="summary-card" style="background: linear-gradient(135deg, #f093fb, #f5576c); color: white;">
                    <div class="summary-label">कुल देना</div>
                    <div class="summary-value">₹${totalGive.toFixed(2)}</div>
                </div>
                <div class="summary-card" style="background: linear-gradient(135deg, #4facfe, #00f2fe); color: white;">
                    <div class="summary-label">कुल खर्चा</div>
                    <div class="summary-value">₹${totalExpense.toFixed(2)}</div>
                </div>
                <div class="summary-card" style="background: linear-gradient(135deg, #27ae60, #2ecc71); color: white;">
                    <div class="summary-label">कुल भुगतान</div>
                    <div class="summary-value">₹${totalPayment.toFixed(2)}</div>
                </div>
                <div class="summary-card" style="background: ${netBalance >= 0 ? '#d4edda' : '#f8d7da'}; 
                     border-left: 5px solid ${netBalance >= 0 ? '#27ae60' : '#e74c3c'};">
                    <div class="summary-label">शुद्ध बैलेंस</div>
                    <div class="summary-value ${netBalance >= 0 ? 'positive' : 'negative'}">
                        ₹${Math.abs(netBalance).toFixed(2)}
                    </div>
                </div>
            </div>
            
            <h3>व्यक्ति-वार सारांश</h3>
            <table>
                <thead>
                    <tr>
                        <th>नाम</th>
                        <th>लेना</th>
                        <th>देना</th>
                        <th>भुगतान</th>
                        <th>बाकी</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        // Add person-wise summary
        this.people.forEach(person => {
            const balance = this.calculatePersonBalance(person.id);
            if (balance.remaining !== 0) {
                htmlContent += `
                    <tr>
                        <td>${person.name}</td>
                        <td style="color: #27ae60;">₹${balance.totalReceive.toFixed(2)}</td>
                        <td style="color: #e74c3c;">₹${balance.totalGive.toFixed(2)}</td>
                        <td style="color: #27ae60;">₹${balance.totalPayment.toFixed(2)}</td>
                        <td style="color: ${balance.remaining > 0 ? '#27ae60' : '#e74c3c'}; font-weight: bold;">
                            ${balance.remaining > 0 ? 'लेना: ' : 'देना: '}₹${Math.abs(balance.remaining).toFixed(2)}
                        </td>
                    </tr>
                `;
            }
        });
        
        htmlContent += `
                </tbody>
            </table>
            
            <div class="footer">
                <div>@harihar.मंडा</div>
                <div>रिपोर्ट तारीख: ${new Date().toLocaleDateString('hi-IN')}</div>
                <div>अपना काम अपना रुपया - हरिहर मंडा</div>
            </div>
            </body>
            </html>
        `;
        
        // Open in new window for printing
        const printWindow = window.open('', '_blank');
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            this.showMessage('मासिक रिपोर्ट तैयार है! प्रिंट डायलॉग खुल गया है।', 'success');
        }, 500);
    }

    // ========== EVENT LISTENERS ==========
    setupEventListeners() {
        // Person form
        document.getElementById('personForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                name: document.getElementById('personName').value,
                phone: document.getElementById('personPhone').value,
                address: document.getElementById('personAddress').value,
                type: document.getElementById('personType').value,
                initialAmount: document.getElementById('initialAmount').value
            };
            
            await this.addPerson(formData);
            this.closeModal('addPersonModal');
        });

        // Group form
        document.getElementById('groupForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const selectedMembers = Array.from(document.querySelectorAll('#availableMembers input:checked'))
                .map(cb => cb.value);
            
            const formData = {
                name: document.getElementById('groupName').value,
                members: selectedMembers
            };
            
            await this.addGroup(formData);
            this.closeModal('addGroupModal');
        });

        // Transaction form
        document.getElementById('transactionForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            let personId = document.getElementById('transactionPerson').value;
            let groupId = null;
            
            if (personId.startsWith('group_')) {
                groupId = personId.replace('group_', '');
                personId = null;
            }
            
            const formData = {
                type: document.getElementById('transactionType').value,
                personId: personId === 'self' ? 'self' : personId,
                groupId: groupId,
                amount: document.getElementById('transactionAmount').value,
                description: document.getElementById('transactionDescription').value,
                date: document.getElementById('transactionDate').value,
                splitType: document.getElementById('splitType').value,
                splitDetails: {}
            };
            
            // Handle custom splits
            if (groupId && formData.splitType === 'custom') {
                const group = this.groups.find(g => g.id === groupId);
                if (group) {
                    group.members.forEach(memberId => {
                        const input = document.getElementById(`split_${memberId}`);
                        if (input) {
                            formData.splitDetails[memberId] = parseFloat(input.value) || 0;
                        }
                    });
                }
            }
            
            await this.addTransaction(formData);
            this.closeModal('addTransactionModal');
        });

        // Payment form
        document.getElementById('paymentForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = {
                personId: document.getElementById('paymentForPersonId').value,
                amount: document.getElementById('paymentAmount').value,
                type: document.getElementById('paymentType').value,
                date: document.getElementById('paymentDate').value,
                notes: document.getElementById('paymentNotes').value
            };
            
            await this.addPayment(formData);
            this.closeModal('addPaymentModal');
            
            if (this.currentPersonId) {
                this.showPersonDetails(this.currentPersonId);
            }
        });

        // Salary form
        document.getElementById('salaryForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = {
                amount: document.getElementById('salaryAmount').value,
                month: document.getElementById('salaryMonth').value,
                year: document.getElementById('salaryYear').value,
                date: document.getElementById('salaryDate').value,
                notes: document.getElementById('salaryNotes').value
            };
            
            await this.addSalary(formData);
            this.closeModal('addSalaryModal');
        });

        // Transaction type change
        document.getElementById('transactionType').addEventListener('change', (e) => {
            this.updateTransactionForm();
        });

        // Transaction person change
        document.getElementById('transactionPerson').addEventListener('change', (e) => {
            const value = e.target.value;
            if (value.startsWith('group_')) {
                document.getElementById('groupOptions').style.display = 'block';
            } else {
                document.getElementById('groupOptions').style.display = 'none';
            }
        });

        // Split type change
        document.getElementById('splitType').addEventListener('change', (e) => {
            const groupId = document.getElementById('transactionPerson').value.replace('group_', '');
            if (e.target.value === 'custom' && groupId) {
                this.showCustomSplitOptions(groupId);
            } else {
                document.getElementById('customSplit').style.display = 'none';
            }
        });

        // Filter change
        document.getElementById('transactionFilter').addEventListener('change', (e) => {
            this.loadTransactions(e.target.value);
        });

        // Month filter change
        document.getElementById('monthFilter').addEventListener('change', () => {
            this.loadTransactions(document.getElementById('transactionFilter').value);
        });

        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const sectionId = e.target.closest('.nav-btn').dataset.section;
                
                // Update active button
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                e.target.closest('.nav-btn').classList.add('active');
                
                // Show selected section
                document.querySelectorAll('.content-section').forEach(section => {
                    section.classList.remove('active');
                });
                document.getElementById(sectionId).classList.add('active');
                
                // Load section data
                this.loadSectionData(sectionId);
            });
        });
    }

    showCustomSplitOptions(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;
        
        const customSplitDiv = document.getElementById('customSplit');
        customSplitDiv.innerHTML = '';
        customSplitDiv.style.display = 'block';
        
        group.members.forEach(memberId => {
            const person = this.people.find(p => p.id === memberId);
            if (person) {
                const div = document.createElement('div');
                div.className = 'form-group';
                div.innerHTML = `
                    <label>${person.name}</label>
                    <input type="number" id="split_${memberId}" placeholder="राशि (₹)" min="0" step="0.01">
                `;
                customSplitDiv.appendChild(div);
            }
        });
    }

    loadSectionData(sectionId) {
        switch(sectionId) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'people':
                this.loadPeople();
                break;
            case 'groups':
                this.loadGroups();
                break;
            case 'transactions':
                this.loadTransactions();
                break;
            case 'reports':
                this.updateDetailedReport();
                break;
            case 'salary':
                this.loadSalaryHistory();
                break;
        }
    }

    loadSalaryHistory() {
        const salaryHistory = document.getElementById('salaryHistory');
        salaryHistory.innerHTML = '';
        
        // Sort by date (newest first)
        this.salary.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        if (this.salary.length === 0) {
            salaryHistory.innerHTML = '<div style="text-align: center; padding: 30px; color: #666;">कोई सैलरी रिकॉर्ड नहीं है</div>';
            return;
        }
        
        this.salary.forEach(salary => {
            const div = document.createElement('div');
            div.className = 'transaction-item';
            div.innerHTML = `
                <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
                    <div style="width: 50px; height: 50px; border-radius: 10px; background: linear-gradient(135deg, #00b09b, #96c93d); 
                         display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">
                        <i class="fas fa-wallet"></i>
                    </div>
                    <div style="flex: 1;">
                        <div style="font-weight: bold; font-size: 16px;">${salary.month} ${salary.year}</div>
                        <div style="color: #666; margin-bottom: 5px;">${salary.notes || 'कोई टिप्पणी नहीं'}</div>
                        <div style="color: #888; font-size: 13px;">
                            <i class="far fa-calendar"></i> ${new Date(salary.date).toLocaleDateString('hi-IN')}
                        </div>
                    </div>
                </div>
                <div style="font-size: 22px; font-weight: bold; color: #27ae60; min-width: 120px; text-align: right;">
                    +₹${salary.amount.toFixed(2)}</div>
            `;
            salaryHistory.appendChild(div);
        });
    }

    updateDetailedReport() {
        const reportDiv = document.getElementById('detailedReport');
        
        // Calculate all totals
        const totalSalary = this.salary.reduce((sum, s) => sum + s.amount, 0);
        
        let totalReceive = 0;
        let totalGive = 0;
        let totalExpense = 0;
        let totalPayment = 0;
        
        this.transactions.forEach(t => {
            if (t.type === 'receive') totalReceive += t.amount;
            else if (t.type === 'give') totalGive += t.amount;
            else if (t.type === 'expense') totalExpense += t.amount;
            else if (t.type === 'payment') totalPayment += t.amount;
        });
        
        const netBalance = totalSalary + totalReceive + totalPayment - totalGive - totalExpense;
        
        let peopleSummary = '';
        this.people.forEach(person => {
            const balance = this.calculatePersonBalance(person.id);
            if (balance.remaining !== 0) {
                peopleSummary += `
                    <div style="padding: 12px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: bold;">${person.name}</div>
                            <div style="color: #666; font-size: 14px;">
                                लेना: ₹${balance.totalReceive.toFixed(2)} | 
                                देना: ₹${balance.totalGive.toFixed(2)} | 
                                भुगतान: ₹${balance.totalPayment.toFixed(2)}
                            </div>
                        </div>
                        <div style="color: ${balance.remaining > 0 ? '#27ae60' : '#e74c3c'}; font-weight: bold; font-size: 18px;">
                            ${balance.remaining > 0 ? 'लेना: ' : 'देना: '}₹${Math.abs(balance.remaining).toFixed(2)}
                        </div>
                    </div>
                `;
            }
        });
        
        reportDiv.innerHTML = `
            <div style="margin-bottom: 30px;">
                <h3 style="color: #2c3e50; margin-bottom: 20px;">कुल रिपोर्ट</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                    <div style="background: linear-gradient(135deg, #00b09b, #96c93d); color: white; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 14px; opacity: 0.9;">कुल सैलरी</div>
                        <div style="font-size: 24px; font-weight: bold;">₹${totalSalary.toFixed(2)}</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 14px; opacity: 0.9;">कुल लेना</div>
                        <div style="font-size: 24px; font-weight: bold;">₹${totalReceive.toFixed(2)}</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #f093fb, #f5576c); color: white; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 14px; opacity: 0.9;">कुल देना</div>
                        <div style="font-size: 24px; font-weight: bold;">₹${totalGive.toFixed(2)}</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 14px; opacity: 0.9;">कुल खर्चा</div>
                        <div style="font-size: 24px; font-weight: bold;">₹${totalExpense.toFixed(2)}</div>
                    </div>
                    <div style="background: linear-gradient(135deg, #27ae60, #2ecc71); color: white; padding: 20px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 14px; opacity: 0.9;">कुल भुगतान</div>
                        <div style="font-size: 24px; font-weight: bold;">₹${totalPayment.toFixed(2)}</div>
                    </div>
                    <div style="background: ${netBalance >= 0 ? '#d4edda' : '#f8d7da'}; padding: 20px; border-radius: 10px; text-align: center;
                         border-left: 5px solid ${netBalance >= 0 ? '#27ae60' : '#e74c3c'};">
                        <div style="font-size: 14px; color: #666;">शुद्ध बैलेंस</div>
                        <div style="font-size: 24px; font-weight: bold; color: ${netBalance >= 0 ? '#27ae60' : '#e74c3c'}">
                            ₹${Math.abs(netBalance).toFixed(2)}
                        </div>
                    </div>
                </div>
            </div>
            
            <div>
                <h3 style="color: #2c3e50; margin-bottom: 20px;">व्यक्ति-वार सारांश</h3>
                <div style="max-height: 400px; overflow-y: auto; background: white; border-radius: 10px; padding: 10px;">
                    ${peopleSummary || '<div style="text-align: center; padding: 30px; color: #666;">कोई डेटा नहीं है</div>'}
                </div>
            </div>
        `;
    }

    setupNavigation() {
        // Already handled in event listeners
    }

    async updateAllBalances() {
        this.updateDashboard();
        this.loadPeople();
        this.loadTransactions();
    }

    // ========== BACKUP AND RESTORE ==========
    backupData() {
        const backup = {
            people: this.people,
            groups: this.groups,
            transactions: this.transactions,
            salary: this.salary,
            payments: this.payments,
            date: new Date().toISOString(),
            version: '2.0'
        };
        
        const dataStr = JSON.stringify(backup, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `money_app_backup_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        this.showMessage('डेटा बैकअप सफलतापूर्वक डाउनलोड हो गया!', 'success');
    }

    restoreData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = e => {
            const file = e.target.files[0];
            const reader = new FileReader();
            
            reader.onload = event => {
                try {
                    const backup = JSON.parse(event.target.result);
                    
                    if (confirm('क्या आप सचमुच डेटा रिस्टोर करना चाहते हैं? मौजूदा डेटा मिट जाएगा!')) {
                        this.people = backup.people || [];
                        this.groups = backup.groups || [];
                        this.transactions = backup.transactions || [];
                        this.salary = backup.salary || [];
                        this.payments = backup.payments || {};
                        
                        this.saveAllData();
                        this.loadAllData();
                        this.updateDashboard();
                        this.loadPeople();
                        this.loadGroups();
                        this.loadTransactions();
                        this.loadSalaryHistory();
                        
                        this.showMessage('डेटा सफलतापूर्वक रिस्टोर हो गया!', 'success');
                    }
                } catch (error) {
                    this.showMessage('बैकअप फाइल गलत है!', 'error');
                }
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }

    clearAllData() {
        if (confirm('क्या आप सचमुच सारा डेटा साफ करना चाहते हैं? यह एक्शन undo नहीं हो सकता!')) {
            localStorage.clear();
            this.people = [];
            this.groups = [];
            this.transactions = [];
            this.salary = [];
            this.payments = {};
            
            this.updateDashboard();
            this.loadPeople();
            this.loadGroups();
            this.loadTransactions();
            this.loadSalaryHistory();
            
            this.showMessage('सारा डेटा साफ हो गया!', 'success');
        }
    }
}

// Initialize the app
window.moneyManager = new MoneyManager();

// Global functions for HTML onclick
function showAddPersonModal() {
    moneyManager.showAddPersonModal();
}

function showAddGroupModal() {
    moneyManager.showAddGroupModal();
}

function showAddTransactionModal() {
    moneyManager.showAddTransactionModal();
}

function showAddPaymentModal() {
    moneyManager.showAddPaymentModal();
}

function showAddSalaryModal() {
    moneyManager.showAddSalaryModal();
}

function closeModal(modalId) {
    moneyManager.closeModal(modalId);
}

function generatePersonPDF() {
    moneyManager.generatePersonPDF();
}

function generateMonthlyReport() {
    moneyManager.generateMonthlyReport();
}

function backupData() {
    moneyManager.backupData();
}

function showAllTransactions() {
    moneyManager.loadTransactions();
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-section="transactions"]').classList.add('active');
    document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
    document.getElementById('transactions').classList.add('active');
}

function updatePersonType() {
    moneyManager.updatePersonType();
}