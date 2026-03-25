import React, { useState, useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { getAuthorVoiceCheck, getComparison, getPhrasingSuggestions } from '../services/geminiService';
import { Wand2, ChevronDown, Maximize2, Minimize2 } from 'lucide-react';
import { ComparisonResponse, RefinedVersion, VoiceCheckResponse } from '../types';
import { draftReducer, initialDraftState } from './editor/draftReducer';
import { FormattingToolbar, FormatType } from './editor/FormattingToolbar';
import { EditorHeader } from './editor/EditorHeader';
import { EditorFooter } from './editor/EditorFooter';
import { EditorModals } from './editor/EditorModals';
import { ComparisonView } from './editor/ComparisonView';
import { SuggestionsPopover } from './editor/SuggestionsPopover';
import { CharacterCreatorModal } from './editor/CharacterCreatorModal';
import { RefinementPresets } from './editor/RefinementPresets';

interface EditorProps {
    draft: string;
    setDraft: (draft: string) => void;
    isRefining: boolean;
    setIsRefining: (isRefining: boolean) => void;
    showToast: (message: string) => void;
}

const Editor: React.FC<EditorProps> = ({ draft, setDraft, isRefining, setIsRefining, showToast }) => {
  const [draftState, dispatchDraft] = useReducer(draftReducer, { ...initialDraftState, present: draft });
  const draftRef = useRef(draftState.present);
  
  useEffect(() => {
    draftRef.current = draftState.present;
  }, [draftState.present]);

  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const [versionHistory, setVersionHistory] = useState<RefinedVersion[]>([]);
  const [currentVersionIndex, setCurrentVersionIndex] = useState<number>(-1);
  
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonCache, setComparisonCache] = useState<{ [key: number]: ComparisonResponse | string }>({});
  const [isComparing, setIsComparing] = useState(false);
  
  const [voiceCheckCache, setVoiceCheckCache] = useState<{ [key: number]: VoiceCheckResponse | string }>({});
  const [isCheckingVoice, setIsCheckingVoice] = useState(false);

  const [selection, setSelection] = useState<{ text: string; start: number; end: number } | null>(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestionsPopover, setShowSuggestionsPopover] = useState(false);
  const [isRefineMenuOpen, setIsRefineMenuOpen] = useState(false);
  
  const [isCreatorModalOpen, setIsCreatorModalOpen] = useState(false);
  const [isEditorExpanded, setIsEditorExpanded] = useState(false);

  const refinementOptions = [
    { key: 'concise', label: 'Make more concise' },
    { key: 'expand', label: 'Expand on this' },
    { key: 'formal', label: 'Make more formal' },
    { key: 'casual', label: 'Make more casual' },
    { key: 'simplify', label: 'Simplify language' },
  ];

  const currentComparison = useMemo(() => comparisonCache[currentVersionIndex], [comparisonCache, currentVersionIndex]);
  const currentVoiceCheck = useMemo(() => voiceCheckCache[currentVersionIndex] || '', [voiceCheckCache, currentVersionIndex]);

  useEffect(() => {
    const savedDraft = localStorage.getItem('echo-draft');
    if (savedDraft) {
        dispatchDraft({ type: 'EXTERNAL_UPDATE', payload: savedDraft });
    }
    
    const savedHistory = localStorage.getItem('echo-version-history');
    if (savedHistory) {
      try {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
          const mappedHistory = parsedHistory.map(item => 
            typeof item === 'string' ? { text: item } : item
          );
          setVersionHistory(mappedHistory);
          setCurrentVersionIndex(mappedHistory.length - 1);
        }
      } catch(e) { console.error("Failed to parse version history", e);}
    }
  }, []);

  useEffect(() => {
    if (draft !== draftState.present) {
        dispatchDraft({ type: 'EXTERNAL_UPDATE', payload: draft });
    }
  }, [draft])

  useEffect(() => {
    setSaveStatus('saving');
    const handler = setTimeout(() => {
        setDraft(draftState.present);
        localStorage.setItem('echo-draft', draftState.present);
        setSaveStatus('saved');
    }, 1000);
    return () => clearTimeout(handler);
  }, [draftState.present, setDraft]);

  useEffect(() => {
    if (saveStatus === 'saved') {
        const timer = setTimeout(() => setSaveStatus('idle'), 2000);
        return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  useEffect(() => {
      const handler = setTimeout(() => {
          if (versionHistory.length > 0) {
              localStorage.setItem('echo-version-history', JSON.stringify(versionHistory))
          }
      }, 500);
      return () => clearTimeout(handler);
  }, [versionHistory])

  const handleCompare = useCallback(async () => {
      if (currentVersionIndex < 0 || comparisonCache[currentVersionIndex]) return;
      setIsComparing(true);
      const result = await getComparison(draftState.present, versionHistory[currentVersionIndex].text);
      setComparisonCache(prev => ({ ...prev, [currentVersionIndex]: result }));
      setIsComparing(false);
  }, [currentVersionIndex, comparisonCache, draftState.present, versionHistory]);

  const handleCheckVoice = useCallback(async () => {
    if (currentVersionIndex < 0 || voiceCheckCache[currentVersionIndex]) return;
    setIsCheckingVoice(true);
    const result = await getAuthorVoiceCheck(draftState.present, versionHistory[currentVersionIndex].text);
    setVoiceCheckCache(prev => ({ ...prev, [currentVersionIndex]: result }));
    setIsCheckingVoice(false);
  }, [currentVersionIndex, voiceCheckCache, draftState.present, versionHistory]);

  const handleFormat = useCallback((format: FormatType) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const { selectionStart, selectionEnd, value } = textarea;
      const selectedText = value.substring(selectionStart, selectionEnd);
      let newText = '';

      switch (format) {
          case 'bold': newText = `**${selectedText}**`; break;
          case 'italic': newText = `*${selectedText}*`; break;
          case 'h3': newText = `### ${selectedText}`; break;
          case 'quote': newText = `> ${selectedText}`; break;
          case 'ul': newText = selectedText.split('\n').map(line => `* ${line}`).join('\n'); break;
          case 'ol': newText = selectedText.split('\n').map((line, i) => `${i + 1}. ${line}`).join('\n'); break;
      }

      const updatedValue = value.substring(0, selectionStart) + newText + value.substring(selectionEnd);
      dispatchDraft({ type: 'SET', payload: updatedValue });
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionStart + newText.length);
  }, []);

  const handleSelectionChange = useCallback((e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const { selectionStart, selectionEnd, value } = e.currentTarget;
    if (selectionStart !== selectionEnd) {
        const text = value.substring(selectionStart, selectionEnd);
        setSelection(prev => {
            if (prev && prev.start === selectionStart && prev.end === selectionEnd && prev.text === text) return prev;
            return { text, start: selectionStart, end: selectionEnd };
        });
    } else {
        setSelection(prev => {
            if (prev === null) return prev;
            setIsRefineMenuOpen(false);
            return null;
        });
    }
  }, []);

  const handleRefineSelection = useCallback(async (instruction: string) => {
    if (!selection || !selection.text.trim()) return;
    setIsRefineMenuOpen(false);
    setIsSuggesting(true);
    setShowSuggestionsPopover(true);
    setSuggestions([]);
    const result = await getPhrasingSuggestions(selection.text, instruction);
    setSuggestions(result);
    setIsSuggesting(false);
  }, [selection]);

  const handleApplySuggestion = useCallback((suggestion: string) => {
    if (!selection) return;
    const { start, end } = selection;
    const newDraft = draftState.present.substring(0, start) + suggestion + draftState.present.substring(end);
    dispatchDraft({ type: 'SET', payload: newDraft });
    setShowSuggestionsPopover(false);
    setSelection(null);
    if (textareaRef.current) {
        const newCursorPos = start + suggestion.length;
        textareaRef.current.focus();
        setTimeout(() => textareaRef.current?.setSelectionRange(newCursorPos, newCursorPos), 0);
    }
  }, [selection, draftState.present]);

  const handleUpdateVersion = useCallback((index: number, content: string) => {
    setVersionHistory(prev => {
        const newHistory = [...prev];
        if (index >= 0 && index < newHistory.length) {
            newHistory[index] = { ...newHistory[index], text: content };
        }
        return newHistory;
    });
  }, []);

  const currentVersion = versionHistory[currentVersionIndex] || { text: '' };

  const wordCount = useMemo(() => {
      const text = draftState.present.trim();
      return text === '' ? 0 : text.split(/\s+/).length;
  }, [draftState.present]);

  const getDraft = useCallback(() => draftRef.current, []);

  const handleNewVersion = useCallback((version: RefinedVersion) => {
      setVersionHistory(prev => {
          const newHistory = [...prev, version];
          setCurrentVersionIndex(newHistory.length - 1);
          return newHistory;
      });
  }, []);

  const handleOpenCreatorModal = useCallback(() => setIsCreatorModalOpen(true), []);
  const handleShowComparison = useCallback(() => {
    setShowComparison(true);
    handleCompare();
    handleCheckVoice();
  }, [handleCompare, handleCheckVoice]);
  const handleAcceptVersion = useCallback((version: string) => dispatchDraft({ type: 'EXTERNAL_UPDATE', payload: version }), []);

  return (
    <div className={`grid grid-cols-1 ${!isEditorExpanded ? 'lg:grid-cols-3 gap-6' : ''} min-h-[800px] flex-1`}>
      <EditorModals 
        showComparison={showComparison}
        currentVersionText={currentVersion.text}
        originalDraft={draftState.present}
        currentComparison={currentComparison}
        currentVoiceCheck={currentVoiceCheck}
        setShowComparison={setShowComparison}
        handleCompare={handleCompare}
        handleCheckVoice={handleCheckVoice}
        isComparing={isComparing}
        isCheckingVoice={isCheckingVoice}
        showSuggestionsPopover={showSuggestionsPopover}
        selection={selection}
        isSuggesting={isSuggesting}
        suggestions={suggestions}
        handleApplySuggestion={handleApplySuggestion}
        setShowSuggestionsPopover={setShowSuggestionsPopover}
        isCreatorModalOpen={isCreatorModalOpen}
        setIsCreatorModalOpen={setIsCreatorModalOpen}
        showToast={showToast}
      />
      
      <div className={`${isEditorExpanded ? 'fixed inset-4 z-30' : 'lg:col-span-2 flex flex-col h-full'}`}>
        <div className="bg-gray-800/50 rounded-lg border border-gray-700 flex flex-col flex-grow relative p-4 min-h-full">
            <EditorHeader 
                selection={selection}
                showSuggestionsPopover={showSuggestionsPopover}
                isRefineMenuOpen={isRefineMenuOpen}
                setIsRefineMenuOpen={setIsRefineMenuOpen}
                refinementOptions={refinementOptions}
                handleRefineSelection={handleRefineSelection}
                isEditorExpanded={isEditorExpanded}
                setIsEditorExpanded={setIsEditorExpanded}
            />
          <FormattingToolbar onFormat={handleFormat} />
          <textarea
            ref={textareaRef}
            value={draftState.present}
            onChange={(e) => dispatchDraft({ type: 'SET', payload: e.target.value })}
            onSelect={handleSelectionChange}
            placeholder="Start writing your draft here..."
            className="w-full h-full flex-grow bg-transparent text-gray-300 placeholder-gray-500 focus:outline-none resize-none leading-relaxed"
            aria-label="Draft editor"
          ></textarea>
          <EditorFooter 
            saveStatus={saveStatus}
            wordCount={wordCount}
          />
        </div>
      </div>

      <div className={`flex flex-col gap-4 h-full ${isEditorExpanded ? 'hidden' : ''}`}>
        <RefinementPresets
            getDraft={getDraft}
            isRefining={isRefining}
            setIsRefining={setIsRefining}
            showToast={showToast}
            onNewVersion={handleNewVersion}
            onOpenCreatorModal={handleOpenCreatorModal}
            versionHistory={versionHistory}
            currentVersionIndex={currentVersionIndex}
            currentVersion={currentVersion}
            setCurrentVersionIndex={setCurrentVersionIndex}
            onShowComparison={handleShowComparison}
            onAcceptVersion={handleAcceptVersion}
            onUpdateVersion={handleUpdateVersion}
        />
      </div>
    </div>
  );
};

export default Editor;
