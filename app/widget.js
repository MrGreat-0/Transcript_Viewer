        console.log("......First......");

        function showError(message) {
    document.getElementById('errorContainer').innerHTML = `
        <div class="card">
            <strong>📭 No conversation records available</strong>
            <div style="margin-top:8px;color:#718096">
                This record does not contain any call interaction data yet.
            </div>
        </div>
    `;
    document.getElementById('headerSubtitle').textContent = 'No data found';
        }

        function formatDuration(seconds) {
            if (!seconds || seconds === 0) return '0 seconds';
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            if (mins > 0) {
                return `${mins} min ${secs} sec`;
            }
            return `${secs} seconds`;
        }

        function getStatusBadge(status) {
            if (!status) return '-';
            const statusLower = status.toLowerCase();
            let className = 'status-badge ';
            
            if (statusLower.includes('complete') || statusLower.includes('success')) {
                className += 'status-completed';
            } else if (statusLower.includes('miss') || statusLower.includes('fail')) {
                className += 'status-missed';
            } else {
                className += 'status-ongoing';
            }
            
            return `<span class="${className}">${status}</span>`;
        }

        function formatTime(timestamp) {
            if (!timestamp) return '';
            const date = new Date(timestamp);
            return date.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
        }

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

        function renderChat(messages) {
            const chatContainer = document.getElementById('chatContainer');
            
            if (!messages || messages.length === 0) {
                chatContainer.innerHTML = `
                    <div class="empty-state">
                        <div>💬</div>
                        <div>No conversation transcript available</div>
                    </div>
                `;
                return;
            }

            chatContainer.innerHTML = '';
            
            messages.forEach((msg, index) => {
                const messageDiv = document.createElement('div');
                
                // role: "assistant" = agent, role: "user" = customer
                const isAgent = msg.role === 'assistant';
                messageDiv.className = `chat-message ${isAgent ? 'agent' : 'customer'}`;
                
                const senderName = isAgent ? 'Agent' : 'Customer';
                const messageText = msg.content || '';
                const timestamp = msg.created_at;
                
                messageDiv.innerHTML = `
                    <div class="chat-bubble">
                        <div class="chat-sender">${senderName}</div>
                        <div class="chat-text">${messageText}</div>
                        ${timestamp ? `<div class="chat-time">${formatTime(timestamp)}</div>` : ''}
                    </div>
                `;
                
                chatContainer.appendChild(messageDiv);
            });

            // Scroll to bottom
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function renderCallDetails(data) {
            // Extract call_data if it exists
            const callData = data.call_data || {};
            
            // Call Details
            document.getElementById('callType').textContent = callData.call_type || data.call_type || 'Unknown';
            document.getElementById('duration').textContent = formatDuration(callData.duration || data.duration || callData.call_duration || data.call_duration);
            document.getElementById('callStatus').innerHTML = getStatusBadge(callData.call_status || data.call_status || callData.status || data.status);
            document.getElementById('ownerName').textContent = data.owner_name || callData.owner_name || '-';
            document.getElementById('customerName').textContent = data.full_name || callData.full_name || data.customer_name || callData.customer_name || '-';
            document.getElementById('dueDate').textContent = formatDate(data.due_date || data.Due_Date);
            
            // Recording
            const recordingEl = document.getElementById('recording');
            const recordingUrl = callData.recording_url || data.recording_url;
            if (recordingUrl) {
                recordingEl.innerHTML = `<a href="${recordingUrl}" target="_blank" class="recording-link">🎧 Play Recording</a>`;
            } else {
                recordingEl.textContent = 'Not available';
            }

            document.getElementById('callDetailsCard').style.display = 'block';
        }

        function renderTranscript(data) {
            // Handle call_messages array
            const messages = data.call_messages || data.messages || data.chat_messages || data.transcript || data.conversation || [];
            
            console.log("Rendering messages:", messages);
            
            renderChat(messages);
            document.getElementById('transcriptCard').style.display = 'block';
        }

        function renderSummary(data) {
            const summaryEl = document.getElementById('summaryContent');
            
            // Check both top level and call_data for summary
            const callData = data.call_data || {};
            const summary = data.summary || callData.summary || data.call_summary || callData.call_summary || data.notes || callData.notes;
            
            if (summary) {
                summaryEl.textContent = summary;
                document.getElementById('summaryCard').style.display = 'block';
            }
        }

        ZOHO.embeddedApp.on("PageLoad", async function (data) {
            try {
                console.log("PageLoad data:", data);
                const taskId = data.EntityId;
                const module = data.Entity;

                if (!taskId || !module) {
                    throw new Error("Missing CRM context");
                }

                const response = await ZOHO.CRM.API.getRecord({
                    Entity: module,
                    RecordID: taskId
                });

                console.log("CRM Response:", response);
                
                const taskData = response.data[0];
const description = taskData.Description;
             
                // Try to parse the description
                let body;
                try {
                    // First, try parsing as direct JSON
                    body = JSON.parse(description);
                    
                    // If body is a string with a 'body' property, parse it again
                    if (body.body && typeof body.body === 'string') {
                        body = JSON.parse(body.body);
                    }
                } catch (parseError) {
                    console.error("JSON Parse Error:", parseError);
                    // If it's already an object, use it directly
                    if (typeof description === 'object') {
                        body = description;
                    } else {
                        throw new Error("Unable to parse description data");
                    }
                }

                console.log("Parsed body:", body);
                console.log("Call messages:", body.call_messages);

                
// Add due date from task to body if not already present
if (!body.due_date && !body.Due_Date) {
    body.due_date = taskData.Due_Date;
}
   

                // Update header
                const customerName = body.full_name || (body.call_data && body.call_data.full_name) || 'Customer';
                document.getElementById('headerSubtitle').textContent = `Call with ${customerName}`;

                // Render all sections
                renderCallDetails(body);
                renderTranscript(body);
                renderSummary(body);

            } catch (error) {
                console.error("Widget error:", error);
                showError(error.message || "Failed to load conversation");
            }
        });

        ZOHO.embeddedApp.init();
        console.log("......Last......");