import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Lightbulb, Sparkles } from 'lucide-react';

interface ReflectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reflection: string) => void;
  question: string;
}

const reflectionQuestions = [
  "What made this habit easy to complete today?",
  "How did completing this habit make you feel?",
  "What environmental impact do you think this habit had?",
  "What motivated you to stick with this habit today?",
  "How can you improve this habit tomorrow?",
  "What would you tell a friend about this eco-habit?",
  "What challenge did you overcome to complete this habit?",
  "How does this habit align with your values?",
  "What did you learn from completing this habit today?",
  "How will you celebrate this small win?"
];

export const getRandomReflectionQuestion = () => {
  return reflectionQuestions[Math.floor(Math.random() * reflectionQuestions.length)];
};

export const ReflectionModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  question 
}: ReflectionModalProps) => {
  const [reflection, setReflection] = useState('');

  const handleSubmit = () => {
    if (reflection.trim()) {
      onSubmit(reflection.trim());
      setReflection('');
      onClose();
    }
  };

  const handleSkip = () => {
    setReflection('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            Quick Reflection
          </DialogTitle>
          <DialogDescription className="text-left">
            Take a moment to reflect on your eco-habit. Sharing your thoughts earns you bonus points!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-3 bg-accent/20 rounded-lg border border-accent">
            <p className="text-sm font-medium text-accent-foreground">
              {question}
            </p>
          </div>

          <Textarea
            placeholder="Share your thoughts... (optional)"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            className="min-h-20 resize-none"
          />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Sparkles className="h-3 w-3 text-bonus" />
              <span>+2 points for reflection</span>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleSkip}>
                Skip
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={!reflection.trim()}
                className="bg-gradient-primary"
              >
                Submit
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};