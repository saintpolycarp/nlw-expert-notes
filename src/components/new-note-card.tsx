import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface NewNoteCardProps {
    onNoteCreated: (content: string) => void;
}

function isSpeechRecognitionAPIAvailable() {
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

export function NewNoteCard({ onNoteCreated }: NewNoteCardProps) {
    const [shouldShowOnboarding, setShouldShowOnboarding] = useState(true);
    const [isRecording, setIsRecording] = useState(false);
    const [content, setContent] = useState('');
    const speechRecognitionRef = useRef<SpeechRecognition | null>(null);

    // Garante que o microfone seja liberado se o componente for desmontado
    useEffect(() => {
        return () => {
            speechRecognitionRef.current?.abort();
        };
    }, []);

    function handleStartEditor() {
        setShouldShowOnboarding(false);
    }

    function handleContentChanged(event: ChangeEvent<HTMLTextAreaElement>) {
        setContent(event.target.value);

        if (event.target.value === '') {
            setShouldShowOnboarding(true);
        }
    }

    function handleSaveNote(event: FormEvent) {
        event.preventDefault();

        const trimmedContent = content.trim();

        if (trimmedContent === '') {
            toast.error('A nota não pode estar vazia.');
            return;
        }

        onNoteCreated(trimmedContent);
        setContent('');
        setShouldShowOnboarding(true);
        toast.success('Nota criada com sucesso!');
    }

    function handleStartRecording() {
        if (!isSpeechRecognitionAPIAvailable()) {
            alert('Seu navegador não suporta gravação de áudio.');
            return;
        }

        const SpeechRecognitionAPI =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        const speechRecognition = new SpeechRecognitionAPI();

        speechRecognition.lang = 'pt-BR';
        speechRecognition.continuous = true;
        speechRecognition.maxAlternatives = 1;
        speechRecognition.interimResults = true;

        // Mantém o texto que já existia e acrescenta a transcrição ao final
        const baseContent = content.trim();

        speechRecognition.onresult = (event) => {
            const transcription = Array.from(event.results).reduce(
                (text, result) => text.concat(result[0].transcript),
                ''
            );

            setContent(
                baseContent ? `${baseContent} ${transcription}` : transcription
            );
        };

        speechRecognition.onerror = (event) => {
            console.error(event.error, event.message);

            if (event.error === 'not-allowed') {
                toast.error('Permissão para usar o microfone foi negada.');
            } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
                toast.error('Ocorreu um erro durante a gravação.');
            }
        };

        // Disparado quando a gravação termina por qualquer motivo
        // (clique do usuário, silêncio, erro ou fechamento do modal)
        speechRecognition.onend = () => {
            setIsRecording(false);

            if (speechRecognitionRef.current === speechRecognition) {
                speechRecognitionRef.current = null;
            }
        };

        speechRecognitionRef.current = speechRecognition;

        setIsRecording(true);
        setShouldShowOnboarding(false);

        speechRecognition.start();
    }

    function handleStopRecording() {
        setIsRecording(false);
        speechRecognitionRef.current?.stop();

        if (content.trim() === '') {
            setShouldShowOnboarding(true);
        }
    }

    function handleOpenChange(open: boolean) {
        if (open) {
            return;
        }

        // Ao fechar o modal, interrompe a gravação em andamento
        if (speechRecognitionRef.current) {
            speechRecognitionRef.current.abort();
            speechRecognitionRef.current = null;
            setIsRecording(false);
        }

        if (content.trim() === '') {
            setContent('');
            setShouldShowOnboarding(true);
        }
    }

    return (
        <Dialog.Root onOpenChange={handleOpenChange}>
            <Dialog.Trigger className="rounded-md flex flex-col bg-slate-700 text-left p-5 gap-3 hover:ring-2 hover:ring-slate-600 focus-visible:ring-2 focus-visible:ring-lime-400 outline-none">
                <span className="text-sm font-medium text-slate-200">
                    Adicionar nota
                </span>
                <p className="text-sm leading-6 text-slate-400">
                    Grave uma nota em áudio que será convertida para texto
                    automaticamente.
                </p>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="inset-0 fixed bg-black/50" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="fixed overflow-hidden inset-0 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-[640px] w-full md:h-[60vh] bg-slate-700 md:rounded-md flex flex-col outline-none"
                >
                    <Dialog.Close className="absolute right-0 top-0 bg-slate-800 p-1.5 text-slate-400 hover:text-slate-100">
                        <X className="size-5" />
                    </Dialog.Close>
                    <form
                        onSubmit={handleSaveNote}
                        className="flex-1 flex flex-col"
                    >
                        <div className="flex flex-1 flex-col gap-3 p-5">
                            <Dialog.Title className="text-sm font-medium text-slate-300">
                                Adicionar nota
                            </Dialog.Title>

                            {shouldShowOnboarding ? (
                                <p className="text-sm leading-6 text-slate-400">
                                    Comece{' '}
                                    <button
                                        type="button"
                                        onClick={handleStartRecording}
                                        className="font-medium text-lime-400 hover:underline"
                                    >
                                        gravando uma nota
                                    </button>{' '}
                                    em áudio ou se preferir{' '}
                                    <button
                                        type="button"
                                        onClick={handleStartEditor}
                                        className="font-medium text-lime-400 hover:underline"
                                    >
                                        utilize apenas texto
                                    </button>
                                    .
                                </p>
                            ) : (
                                <textarea
                                    autoFocus
                                    className="text-sm leading-6 text-slate-400 bg-transparent resize-none flex-1 outline-none"
                                    onChange={handleContentChanged}
                                    value={content}
                                />
                            )}
                        </div>

                        {isRecording ? (
                            <button
                                type="button"
                                onClick={handleStopRecording}
                                className="w-full flex items-center justify-center gap-2 bg-slate-900 py-4 text-center text-sm text-slate-300 outline-none font-medium hover:text-slate-100"
                            >
                                <div className="size-3 rounded-full bg-red-500 animate-pulse" />
                                Gravando! (clique para interromper)
                            </button>
                        ) : (
                            <button
                                type="submit"
                                className="w-full bg-lime-400 py-4 text-center text-sm text-lime-950 outline-none font-medium hover:bg-lime-500"
                            >
                                Salvar nota
                            </button>
                        )}
                    </form>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
