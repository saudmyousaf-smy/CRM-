import React, { useState, useEffect } from 'react';
import { Users, FileText, CheckCircle, Clock, Send, AlertCircle, Calendar, User, Mail, Phone, Building } from 'lucide-react';

const AccountancyCRM = () => {
  const [activeTab, setActiveTab] = useState('leads');
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const leadsData = await window.storage.get('crm-leads');
      const clientsData = await window.storage.get('crm-clients');
      const tasksData = await window.storage.get('crm-tasks');
      
      if (leadsData) setLeads(JSON.parse(leadsData.value));
      if (clientsData) setClients(JSON.parse(clientsData.value));
      if (tasksData) setTasks(JSON.parse(tasksData.value));
    } catch (error) {
      console.log('No existing data found, starting fresh');
    }
  };

  const saveData = async (type, data) => {
    try {
      await window.storage.set(`crm-${type}`, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  const addLead = (leadData) => {
    const newLead = {
      id: Date.now(),
      ...leadData,
      status: 'new',
      createdAt: new Date().toISOString(),
      lastContact: new Date().toISOString()
    };
    const updated = [...leads, newLead];
    setLeads(updated);
    saveData('leads', updated);
  };

  const convertToClient = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    const newClient = {
      id: Date.now(),
      ...lead,
      kycStatus: 'pending',
      kycDocuments: {
        passport: { uploaded: false, verified: false },
        bankStatement: { uploaded: false, verified: false },
        proofOfAddress: { uploaded: false, verified: false },
        taxReturns: { uploaded: false, verified: false }
      },
      remindersSent: 0,
      lastReminderDate: null,
      convertedAt: new Date().toISOString()
    };

    const updatedClients = [...clients, newClient];
    const updatedLeads = leads.filter(l => l.id !== leadId);
    
    setClients(updatedClients);
    setLeads(updatedLeads);
    saveData('clients', updatedClients);
    saveData('leads', updatedLeads);
    
    sendKYCReminder(newClient.id);
  };

  const sendKYCReminder = (clientId) => {
    const client = clients.find(c => c.id === clientId);
    if (!client || client.kycStatus === 'completed') return;

    const updatedClients = clients.map(c => {
      if (c.id === clientId) {
        return {
          ...c,
          remindersSent: (c.remindersSent || 0) + 1,
          lastReminderDate: new Date().toISOString()
        };
      }
      return c;
    });

    setClients(updatedClients);
    saveData('clients', updatedClients);
    
    alert(`KYC Reminder sent to ${client.name} via Email & WhatsApp\n\nEmail: ${client.email}\nPhone: ${client.phone}`);
  };

  const uploadDocument = (clientId, docType) => {
    const updatedClients = clients.map(c => {
      if (c.id === clientId) {
        const updatedDocs = { ...c.kycDocuments };
        updatedDocs[docType] = { uploaded: true, verified: false, uploadedAt: new Date().toISOString() };
        
        const allUploaded = Object.values(updatedDocs).every(doc => doc.uploaded);
        
        return {
          ...c,
          kycDocuments: updatedDocs,
          kycStatus: allUploaded ? 'review' : 'pending'
        };
      }
      return c;
    });

    setClients(updatedClients);
    saveData('clients', updatedClients);
  };

  const verifyDocument = (clientId, docType) => {
    const updatedClients = clients.map(c => {
      if (c.id === clientId) {
        const updatedDocs = { ...c.kycDocuments };
        updatedDocs[docType] = { ...updatedDocs[docType], verified: true };
        
        const allVerified = Object.values(updatedDocs).every(doc => doc.verified);
        
        return {
          ...c,
          kycDocuments: updatedDocs,
          kycStatus: allVerified ? 'completed' : c.kycStatus
        };
      }
      return c;
    });

    setClients(updatedClients);
    saveData('clients', updatedClients);
  };

  const createTask = (clientId, taskData) => {
    const client = clients.find(c => c.id === clientId);
    if (!client || client.kycStatus !== 'completed') {
      alert('KYC must be completed before creating tasks');
      return;
    }

    const newTask = {
      id: Date.now(),
      clientId,
      clientName: client.name,
      ...taskData,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const updated = [...tasks, newTask];
    setTasks(updated);
    saveData('tasks', updated);
  };

  const updateTaskStatus = (taskId, newStatus) => {
    const updated = tasks.map(t => 
      t.id === taskId ? { ...t, status: newStatus, completedAt: newStatus === 'completed' ? new Date().toISOString() : t.completedAt } : t
    );
    setTasks(updated);
    saveData('tasks', updated);
  };

  const openModal = (type, item = null) => {
    setModalType(type);
    setSelectedItem(item);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setModalType('');
    setSelectedItem(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Building className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Accountancy CRM</h1>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => openModal('lead')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center space-x-2"
              >
                <Users className="w-4 h-4" />
                <span>Add Lead</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-6">
        <div className="bg-white rounded-lg shadow-sm p-1 flex space-x-1">
          {[
            { id: 'leads', label: 'Leads', icon: Users, count: leads.length },
            { id: 'clients', label: 'Clients', icon: FileText, count: clients.length },
            { id: 'tasks', label: 'Tasks', icon: Calendar, count: tasks.filter(t => t.status === 'pending').length }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-md transition ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="font-medium">{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-blue-700' : 'bg-gray-200'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {activeTab === 'leads' && (
          <div className="grid gap-4">
            {leads.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">No leads yet</h3>
                <p className="text-gray-500">Add your first lead to get started</p>
              </div>
            ) : (
              leads.map(lead => (
                <div key={lead.id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{lead.name}</h3>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center text-gray-600 text-sm">
                          <Mail className="w-4 h-4 mr-2" />
                          {lead.email}
                        </div>
                        <div className="flex items-center text-gray-600 text-sm">
                          <Phone className="w-4 h-4 mr-2" />
                          {lead.phone}
                        </div>
                        <div className="flex items-center text-gray-600 text-sm">
                          <Building className="w-4 h-4 mr-2" />
                          {lead.company}
                        </div>
                      </div>
                      <div className="mt-3">
                        <span className="text-xs text-gray-500">Service Required: </span>
                        <span className="text-sm font-medium text-gray-700">{lead.service}</span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <button
                        onClick={() => convertToClient(lead.id)}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition text-sm"
                      >
                        Convert to Client
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="grid gap-4">
            {clients.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">No clients yet</h3>
                <p className="text-gray-500">Convert leads to clients to start KYC process</p>
              </div>
            ) : (
              clients.map(client => (
                <div key={client.id} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{client.name}</h3>
                      <p className="text-sm text-gray-600">{client.company}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        client.kycStatus === 'completed' ? 'bg-green-100 text-green-800' :
                        client.kycStatus === 'review' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        KYC: {client.kycStatus.toUpperCase()}
                      </span>
                      {client.kycStatus !== 'completed' && (
                        <button
                          onClick={() => sendKYCReminder(client.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Send KYC Reminder"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {Object.entries(client.kycDocuments).map(([docType, doc]) => (
                      <div key={docType} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700 capitalize">
                            {docType.replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                          {doc.verified ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : doc.uploaded ? (
                            <Clock className="w-5 h-5 text-yellow-600" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-red-600" />
                          )}
                        </div>
                        <div className="flex space-x-2">
                          {!doc.uploaded ? (
                            <button
                              onClick={() => uploadDocument(client.id, docType)}
                              className="flex-1 bg-blue-50 text-blue-700 px-3 py-1 rounded text-xs hover:bg-blue-100 transition"
                            >
                              Upload
                            </button>
                          ) : !doc.verified ? (
                            <button
                              onClick={() => verifyDocument(client.id, docType)}
                              className="flex-1 bg-green-50 text-green-700 px-3 py-1 rounded text-xs hover:bg-green-100 transition"
                            >
                              Verify
                            </button>
                          ) : (
                            <span className="text-xs text-green-600 font-medium">Verified ✓</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {client.remindersSent > 0 && (
                    <div className="bg-blue-50 rounded-lg p-3 mb-3">
                      <p className="text-xs text-blue-800">
                        Reminders sent: {client.remindersSent} | Last: {new Date(client.lastReminderDate).toLocaleDateString()}
                      </p>
                    </div>
                  )}

                  {client.kycStatus === 'completed' && (
                    <button
                      onClick={() => openModal('task', client)}
                      className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                    >
                      Create Task Assignment
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="grid gap-4">
            {tasks.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center">
                <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-600 mb-2">No tasks yet</h3>
                <p className="text-gray-500">Create tasks for clients with completed KYC</p>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
                      <p className="text-sm text-gray-600 mt-1">{task.clientName}</p>
                      <p className="text-sm text-gray-700 mt-2">{task.description}</p>
                      <div className="mt-3 flex items-center space-x-4 text-sm">
                        <div className="flex items-center text-gray-600">
                          <User className="w-4 h-4 mr-1" />
                          {task.assignedTo}
                        </div>
                        <div className="flex items-center text-gray-600">
                          <Calendar className="w-4 h-4 mr-1" />
                          Due: {new Date(task.deadline).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 space-y-2">
                      <select
                        value={task.status}
                        onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium border-2 ${
                          task.status === 'completed' ? 'bg-green-100 text-green-800 border-green-300' :
                          task.status === 'in-progress' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                          'bg-gray-100 text-gray-800 border-gray-300'
                        }`}
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            {modalType === 'lead' && (
              <LeadForm onSubmit={(data) => { addLead(data); closeModal(); }} onCancel={closeModal} />
            )}
            {modalType === 'task' && selectedItem && (
              <TaskForm client={selectedItem} onSubmit={(data) => { createTask(selectedItem.id, data); closeModal(); }} onCancel={closeModal} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const LeadForm = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    service: 'Tax Returns'
  });

  const handleSubmit = () => {
    if (formData.name && formData.email && formData.phone && formData.company) {
      onSubmit(formData);
    } else {
      alert('Please fill in all fields');
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Add New Lead</h2>
      <div className="space-y-4">
        <input
          type="text"
          placeholder="Full Name"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <input
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <input
          type="tel"
          placeholder="Phone"
          value={formData.phone}
          onChange={(e) => setFormData({...formData, phone: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <input
          type="text"
          placeholder="Company"
          value={formData.company}
          onChange={(e) => setFormData({...formData, company: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <select
          value={formData.service}
          onChange={(e) => setFormData({...formData, service: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <option>Tax Returns</option>
          <option>Bookkeeping</option>
          <option>Payroll</option>
          <option>VAT Returns</option>
          <option>Company Formation</option>
          <option>Annual Accounts</option>
        </select>
      </div>
      <div className="flex space-x-3 mt-6">
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Add Lead
        </button>
      </div>
    </div>
  );
};

const TaskForm = ({ client, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedTo: '',
    deadline: ''
  });

  const handleSubmit = () => {
    if (formData.title && formData.description && formData.assignedTo && formData.deadline) {
      onSubmit(formData);
    } else {
      alert('Please fill in all fields');
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Create Task for {client.name}</h2>
      <div className="space-y-4">
        <input
          type="text"
          placeholder="Task Title"
          value={formData.title}
          onChange={(e) => setFormData({...formData, title: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <textarea
          placeholder="Task Description"
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
          rows={3}
        />
        <input
          type="text"
          placeholder="Assigned To (Team Member)"
          value={formData.assignedTo}
          onChange={(e) => setFormData({...formData, assignedTo: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <input
          type="date"
          value={formData.deadline}
          onChange={(e) => setFormData({...formData, deadline: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>
      <div className="flex space-x-3 mt-6">
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          Create Task
        </button>
      </div>
    </div>
  );
};

export default AccountancyCRM;