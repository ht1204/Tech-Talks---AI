/**
 * AgentSection Component
 * The original AI Software Development Agent chat experience
 */

import Header from '../components/Header';
import PhaseIndicator from '../components/PhaseIndicator';
import ToolsPanel from '../components/ToolsPanel';
import WelcomeScreen from '../components/WelcomeScreen';
import ChatMessage from '../components/ChatMessage';
import LoadingIndicator from '../components/LoadingIndicator';
import InputArea from '../components/InputArea';
import Footer from '../components/Footer';
import { useAgentChat } from '../hooks/useAgentChat';
import { useScrollToBottom } from '../hooks/useScrollToBottom';

const AgentSection = () => {
  const {
    messages,
    input,
    setInput,
    isLoading,
    agentPhase,
    toolsUsed,
    sendMessage
  } = useAgentChat();

  const chatEndRef = useScrollToBottom(messages);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      overflow: 'hidden'
    }}>
      <Header />
      <PhaseIndicator agentPhase={agentPhase} />
      <ToolsPanel toolsUsed={toolsUsed} />

      {/* Chat Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.length === 0 && <WelcomeScreen onPromptSelect={setInput} />}

        {messages.map((msg, idx) => (
          <ChatMessage key={idx} message={msg} />
        ))}

        {isLoading && <LoadingIndicator agentPhase={agentPhase} />}

        <div ref={chatEndRef} />
      </div>

      <InputArea
        input={input}
        setInput={setInput}
        isLoading={isLoading}
        onSend={sendMessage}
      />
      <Footer />
    </div>
  );
};

export default AgentSection;
