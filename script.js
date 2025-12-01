document.addEventListener('DOMContentLoaded', () => {
    // 輔助函數：將日期格式化為 YYYY-MM-DD
    const formatDate = (date) => date.toISOString().split('T')[0];

    // 輔助函數：計算兩個日期之間的天數
    const getDaysDifference = (startDate, endDate) => {
        const start = new Date(startDate);
        const end = new Date(endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        // 加 1 包含當天
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    };

    // 輔助函數：在指定日期上增加天數
    const addDays = (dateString, days) => {
        const date = new Date(dateString);
        date.setDate(date.getDate() + days);
        return date;
    };

    // 獲取甘特圖的顯示日期範圍
    function getProjectDateRange(allTasks) {
        let minOverallDate = null; 
        let maxOverallDate = null; 
        let hasValidTasks = false;

        allTasks.forEach(task => {
            const start = new Date(task.startDate);
            if (isNaN(start.getTime())) return; 

            const end = addDays(task.startDate, task.duration - 1); 

            if (!minOverallDate || start < minOverallDate) {
                minOverallDate = start;
            }
            if (!maxOverallDate || end > maxOverallDate) {
                maxOverallDate = end;
            }
            hasValidTasks = true;
        });

        let finalMinDateForGantt = null;
        let finalMaxDateForGantt = null;

        if (!hasValidTasks) {
            finalMinDateForGantt = new Date(); 
            finalMinDateForGantt.setHours(0, 0, 0, 0);
            finalMaxDateForGantt = addDays(finalMinDateForGantt, 30);
        } else {
            minOverallDate.setHours(0, 0, 0, 0);
            maxOverallDate.setHours(0, 0, 0, 0);
            
            // 設定為當月 1 號開始
            finalMinDateForGantt = new Date(minOverallDate.getFullYear(), minOverallDate.getMonth(), 1); 
            // 結束日往後延 15 天，確保有空間滑動
            finalMaxDateForGantt = addDays(maxOverallDate, 15); 
        }
        
        return { minDate: finalMinDateForGantt, maxDate: finalMaxDateForGantt };
    }

    // 初始數據 (Status: 2=已完成, 0=未完成。進行中將由日期自動計算)
    const coreFeatures = [
        { id: 'etl_data_ingestion', name: 'ETL 資料擷取與轉換', status: 2, duration: 5, startDate: '2025-10-01' },
        { id: 'sentiment_analysis', name: '新聞情感分析', status: 2, duration: 3, startDate: '2025-10-06' },
        { id: 'db_integration', name: '資料庫整合與儲存', status: 2, duration: 4, startDate: '2025-10-09' },
        { id: 'api_endpoint', name: 'FastAPI REST API 建置', status: 2, duration: 6, startDate: '2025-10-13' },
        { id: 'basic_query_filter', name: 'API 基本查詢與篩選', status: 0, duration: 8, startDate: '2025-10-19' }, // 假設未完成
        { id: 'full_text_search', name: '進階全文檢索優化', status: 0, duration: 7, startDate: '2025-10-27' },
        { id: 'data_visualization', name: '數據視覺化介面', status: 0, duration: 10, startDate: '2025-11-03' },
    ];

    const optimizationFeatures = [
        { id: 'rate_limiting', name: 'API 限速與安全強化', status: 0, duration: 5, startDate: '2025-11-13' },
        { id: 'caching_mechanism', name: '數據快取機制 (Redis)', status: 0, duration: 7, startDate: '2025-11-18' },
        { id: 'scheduled_etl', name: 'ETL 定時排程', status: 0, duration: 6, startDate: '2025-11-25' },
        { id: 'user_authentication', name: '用戶身份驗證', status: 0, duration: 8, startDate: '2025-12-01' },
        { id: 'realtime_updates', name: '實時新聞推送', status: 0, duration: 12, startDate: '2025-12-09' },
    ];

    // DOM 元素
    const coreFeaturesListDiv = document.querySelector('.core-features-tasks-list');
    const optimizationTasksListDiv = document.querySelector('.optimization-tasks-list');
    const totalProgressBar = document.querySelector('.total-progress-bar');
    const progressPercentageText = document.querySelector('.progress-percentage');
    
    const mainGanttTimelineDiv = document.getElementById('main-gantt-timeline'); 
    const mainGanttChartContentDiv = document.getElementById('main-gantt-chart-content');

    const optimizationGanttTimelineDiv = document.getElementById('optimization-gantt-timeline');
    const optimizationGanttChartContentDiv = document.getElementById('optimization-gantt-chart-content');

    const newCoreTaskNameInput = document.getElementById('new-core-task-name');
    const newCoreTaskDurationInput = document.getElementById('new-core-task-duration');
    const newCoreTaskStartDateInput = document.getElementById('new-core-task-startdate');
    const addCoreTaskBtn = document.getElementById('add-core-task-btn');

    const newOptimizationTaskNameInput = document.getElementById('new-optimization-task-name');
    const newOptimizationTaskDurationInput = document.getElementById('new-optimization-task-duration');
    const newOptimizationTaskStartDateInput = document.getElementById('new-optimization-task-startdate');
    const addOptimizationTaskBtn = document.getElementById('add-optimization-task-btn');

    const DAY_WIDTH_PX = 30; 
    const today = new Date();
    // 為了測試方便，您可以取消註解下面這行來"假裝"今天是某一天，看看進行中效果
    // today.setFullYear(2025, 9, 20); // 注意：月份是 0-11，所以 9 是 10月

    newCoreTaskStartDateInput.value = formatDate(new Date());
    newOptimizationTaskStartDateInput.value = formatDate(new Date());

    // 渲染時間軸 (Header)
    function renderTimeline(timelineContainer, minDate, maxDate) {
        timelineContainer.innerHTML = ''; 

        // 左側：任務名稱標題 (200px)
        const headerLabel = document.createElement('div');
        headerLabel.classList.add('timeline-header-label');
        headerLabel.textContent = '任務名稱';
        timelineContainer.appendChild(headerLabel);

        // 右側：日期滾動容器
        const timelineDaysContent = document.createElement('div');
        timelineDaysContent.classList.add('timeline-days-container'); 
        timelineContainer.appendChild(timelineDaysContent);

        // 月份行
        const monthRow = document.createElement('div'); 
        monthRow.classList.add('timeline-month-row');
        timelineDaysContent.appendChild(monthRow);

        // 日期數字行
        const dayNumbersRow = document.createElement('div');
        dayNumbersRow.classList.add('timeline-day-numbers-row');
        dayNumbersRow.style.whiteSpace = 'nowrap';
        timelineDaysContent.appendChild(dayNumbersRow);

        let currentDate = new Date(minDate);
        currentDate.setHours(0, 0, 0, 0); 
        maxDate.setHours(0, 0, 0, 0);     

        let dayIndex = 0;
        let daysHtmlSegments = []; 
        let currentMonthSegment = null; 

        while (currentDate <= maxDate) {
            const currentMonthForLabel = currentDate.getMonth();
            const currentYearForLabel = currentDate.getFullYear();

            daysHtmlSegments.push(`<div class="timeline-day" style="min-width: ${DAY_WIDTH_PX}px;">${currentDate.getDate()}</div>`);

            if (currentDate.getDate() === 1 || dayIndex === 0) { 
                if (currentDate.getDate() === 1 && currentMonthSegment) {
                    const prevMonthStartDayIndex = parseInt(currentMonthSegment.dataset.startIndex, 10);
                    const prevMonthWidth = (dayIndex - prevMonthStartDayIndex) * DAY_WIDTH_PX;
                    currentMonthSegment.style.width = `${prevMonthWidth}px`;
                }
                
                if (currentDate.getDate() === 1 || dayIndex === 0) {
                    currentMonthSegment = document.createElement('div');
                    currentMonthSegment.classList.add('timeline-month-segment');
                    currentMonthSegment.textContent = `${currentYearForLabel}-${(currentMonthForLabel + 1).toString().padStart(2, '0')}`;
                    currentMonthSegment.style.left = `${dayIndex * DAY_WIDTH_PX}px`; 
                    currentMonthSegment.dataset.startIndex = dayIndex; 
                    monthRow.appendChild(currentMonthSegment);
                }
            }

            currentDate.setDate(currentDate.getDate() + 1); 
            dayIndex++;
        }

        if (currentMonthSegment) {
            const prevMonthStartDayIndex = parseInt(currentMonthSegment.dataset.startIndex, 10);
            const finalMonthWidth = (dayIndex - prevMonthStartDayIndex) * DAY_WIDTH_PX;
            currentMonthSegment.style.width = `${finalMonthWidth}px`;
        }
        
        dayNumbersRow.insertAdjacentHTML('beforeend', daysHtmlSegments.join(''));
        
        const totalTimelineWidth = dayIndex * DAY_WIDTH_PX;
        dayNumbersRow.style.width = `${totalTimelineWidth}px`; 
        monthRow.style.width = `${totalTimelineWidth}px`; 
    }
    
    // 渲染任務與甘特圖 (Body)
    function renderTasksAndGantt(tasks, listContainer, ganttContentContainer, timelineContainer, isOptimization = false) {
        listContainer.innerHTML = '';
        ganttContentContainer.innerHTML = '';

        const allTasks = [...coreFeatures, ...optimizationFeatures];
        const { minDate, maxDate } = getProjectDateRange(allTasks);
        renderTimeline(timelineContainer, minDate, maxDate); 

        // 用於比較的「今天」日期，清除時間部分
        const checkDate = new Date(today);
        checkDate.setHours(0, 0, 0, 0); 

        tasks.forEach(task => {
            const taskStartDate = new Date(task.startDate);
            taskStartDate.setHours(0, 0, 0, 0);
            const taskEndDate = addDays(task.startDate, task.duration - 1);
            taskEndDate.setHours(0, 0, 0, 0);

            let displayStatusClass = ''; 
            let displayStatusText = ''; 

            // --- 核心邏輯修改：自動判斷狀態 ---
            if (task.status === 2) {
                // 如果勾選了，就是已完成
                displayStatusClass = 'completed';
                displayStatusText = '已完成';
            } else {
                // 如果沒勾選，根據日期判斷
                if (checkDate > taskEndDate) {
                    // 今天 > 結束日 = 延遲
                    displayStatusClass = 'delayed'; 
                    displayStatusText = '延遲 (超時)';
                } else if (checkDate >= taskStartDate && checkDate <= taskEndDate) {
                    // 今天介於開始與結束之間 = 進行中
                    displayStatusClass = 'in-progress';
                    displayStatusText = '進行中';
                } else {
                    // 今天 < 開始日 = 未開始
                    displayStatusClass = 'not-started';
                    displayStatusText = '未開始';
                }
            }
            // ------------------------------------
            
            // 任務列表渲染
            const taskItem = document.createElement('div');
            taskItem.classList.add('task-item');
            taskItem.innerHTML = `
                <input type="checkbox" id="${task.id}" ${task.status === 2 ? 'checked' : ''} 
                       data-task-id="${task.id}" data-is-optimization="${isOptimization}">
                <label for="${task.id}" class="status-${displayStatusClass}">${task.name} <span class="task-current-status">(${displayStatusText})</span></label>
                <div class="task-controls">
                    <input type="number" value="${task.duration}" min="1" 
                           data-task-id="${task.id}" data-is-optimization="${isOptimization}" class="task-duration-input" aria-label="天數">
                    <input type="date" value="${formatDate(new Date(task.startDate))}" 
                           data-task-id="${task.id}" data-is-optimization="${isOptimization}" class="task-startdate-input" aria-label="開始日期">
                </div>
                <span class="task-end-date">完成: ${formatDate(taskEndDate)}</span>
            `;
            listContainer.appendChild(taskItem);

            // 甘特圖條渲染
            const ganttRow = document.createElement('div');
            ganttRow.classList.add('gantt-row');
            ganttRow.innerHTML = `
                <div class="gantt-label">${task.name}</div>
                <div class="gantt-bar-container">
                    <div class="gantt-bar ${displayStatusClass}"></div>
                </div>
            `;
            ganttContentContainer.appendChild(ganttRow);

            const barDiv = ganttRow.querySelector('.gantt-bar');
            
            const startOffsetDays = getDaysDifference(minDate, taskStartDate); 
            
            let finalLeft = startOffsetDays * DAY_WIDTH_PX;
            if (taskStartDate < minDate) {
                 finalLeft = 0; 
            }

            barDiv.style.left = `${finalLeft}px`;
            barDiv.style.width = `${task.duration * DAY_WIDTH_PX}px`;
        });
        
        // 強制設定內容區每一行的寬度
        const timelineWidth = timelineContainer.querySelector('.timeline-day-numbers-row').style.width;
        const allRows = ganttContentContainer.querySelectorAll('.gantt-row');
        allRows.forEach(row => {
            row.style.minWidth = `calc(200px + ${timelineWidth})`; 
        });

        // 綁定事件
        listContainer.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', handleTaskChange);
        });
        listContainer.querySelectorAll('.task-duration-input').forEach(input => {
            input.addEventListener('change', handleTaskChange);
        });
        listContainer.querySelectorAll('.task-startdate-input').forEach(input => {
            input.addEventListener('change', handleTaskChange);
        });
    }

    function handleTaskChange(event) {
        const target = event.target;
        const taskId = target.dataset.taskId;
        const isOptimization = target.dataset.isOptimization === 'true';
        let tasksArray = isOptimization ? optimizationFeatures : coreFeatures;
        const task = tasksArray.find(t => t.id === taskId);

        if (task) {
            if (target.type === 'checkbox') {
                task.status = target.checked ? 2 : 0; 
            } else if (target.classList.contains('task-duration-input')) {
                task.duration = parseInt(target.value, 10) || 1;
            } else if (target.classList.contains('task-startdate-input')) {
                task.startDate = target.value; 
            }
            renderAll();
        }
    }

    function updateTotalProgress() {
        const allTasks = [...coreFeatures, ...optimizationFeatures];
        let totalWeightedDuration = 0;
        let completedWeightedDuration = 0;

        // 計算進度條邏輯
        const checkDate = new Date(today);
        checkDate.setHours(0, 0, 0, 0);

        allTasks.forEach(task => {
            totalWeightedDuration += task.duration;
            
            if (task.status === 2) { 
                // 已完成：算 100%
                completedWeightedDuration += task.duration;
            } else {
                // 檢查是否是進行中
                const taskStartDate = new Date(task.startDate);
                taskStartDate.setHours(0, 0, 0, 0);
                const taskEndDate = addDays(task.startDate, task.duration - 1);
                taskEndDate.setHours(0, 0, 0, 0);

                if (checkDate >= taskStartDate && checkDate <= taskEndDate) {
                    // 進行中：算 50% 權重 (模擬正在做)
                    completedWeightedDuration += task.duration * 0.5;
                }
                // 未開始或延遲：算 0%
            }
        });

        const overallProgressPercentage = totalWeightedDuration > 0 ? (completedWeightedDuration / totalWeightedDuration) * 100 : 0;
        totalProgressBar.style.width = `${overallProgressPercentage.toFixed(0)}%`;
        progressPercentageText.textContent = `${overallProgressPercentage.toFixed(0)}% 已完成`;
        if (overallProgressPercentage > 5) {
            totalProgressBar.textContent = `${overallProgressPercentage.toFixed(0)}%`;
        } else {
            totalProgressBar.textContent = '';
        }
    }

    function handleAddTask(isOptimization) {
        const taskNameInput = isOptimization ? newOptimizationTaskNameInput : newCoreTaskNameInput;
        const taskDurationInput = isOptimization ? newOptimizationTaskDurationInput : newCoreTaskDurationInput;
        const taskStartDateInput = isOptimization ? newOptimizationTaskStartDateInput : newCoreTaskStartDateInput;
        
        const name = taskNameInput.value.trim();
        const duration = parseInt(taskDurationInput.value, 10);
        const startDate = taskStartDateInput.value;

        if (!name || isNaN(duration) || duration < 1 || !startDate) {
            alert('請填寫完整的任務名稱、天數和開始日期！');
            return;
        }

        const newTaskId = `${isOptimization ? 'opt' : 'core'}_task_${Date.now()}`; 
        const newTask = {
            id: newTaskId,
            name: name,
            status: 0, 
            duration: duration,
            startDate: startDate,
        };

        if (isOptimization) {
            optimizationFeatures.push(newTask);
        } else {
            coreFeatures.push(newTask);
        }

        taskNameInput.value = '';
        taskDurationInput.value = '1';
        taskStartDateInput.value = formatDate(new Date()); 
        renderAll(); 
    }

    addCoreTaskBtn.addEventListener('click', () => handleAddTask(false));
    addOptimizationTaskBtn.addEventListener('click', () => handleAddTask(true));

    // 滾動同步
    function setupScrollSync() {
        const syncElements = (timelineId, contentId) => {
            const timelineDiv = document.getElementById(timelineId);
            const contentDiv = document.getElementById(contentId);
            if (!timelineDiv || !contentDiv) return;

            const timelineScrollArea = timelineDiv.querySelector('.timeline-days-container');
            const contentScrollArea = contentDiv; 

            let isScrolling = false;

            const onScroll = (source, target) => {
                if (!isScrolling) {
                    isScrolling = true;
                    window.requestAnimationFrame(() => {
                        target.scrollLeft = source.scrollLeft;
                        isScrolling = false;
                    });
                }
            };

            timelineScrollArea.addEventListener('scroll', () => onScroll(timelineScrollArea, contentScrollArea));
            contentScrollArea.addEventListener('scroll', () => onScroll(contentScrollArea, timelineScrollArea));
        };

        syncElements('main-gantt-timeline', 'main-gantt-chart-content');
        syncElements('optimization-gantt-timeline', 'optimization-gantt-chart-content');
    }

    function renderAll() {
        renderTasksAndGantt(coreFeatures, coreFeaturesListDiv, mainGanttChartContentDiv, mainGanttTimelineDiv, false);
        renderTasksAndGantt(optimizationFeatures, optimizationTasksListDiv, optimizationGanttChartContentDiv, optimizationGanttTimelineDiv, true);
        updateTotalProgress();
        setTimeout(setupScrollSync, 0); 
    }

    renderAll();
});