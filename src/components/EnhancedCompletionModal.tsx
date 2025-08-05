import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Camera, Upload, X, Check, Star, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EnhancedCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    photoUrl?: string;
    reflection?: string;
    validationScore?: number;
    reflectionScore?: number;
  }) => void;
  habitTitle: string;
  habitDescription: string;
  isBonus?: boolean;
}

export const EnhancedCompletionModal = ({
  isOpen,
  onClose,
  onSubmit,
  habitTitle,
  habitDescription,
  isBonus = false
}: EnhancedCompletionModalProps) => {
  const [step, setStep] = useState<'choice' | 'photo' | 'reflection' | 'both'>('choice');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [reflection, setReflection] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    score: number;
    bonusPoints: number;
    reasoning: string;
  } | null>(null);
  const [reflectionResult, setReflectionResult] = useState<{
    score: number;
    bonusPoints: number;
    feedback: string;
  } | null>(null);
  const { toast } = useToast();

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPhoto(file);
      const previewUrl = URL.createObjectURL(file);
      setPhotoPreview(previewUrl);
    }
  };

  const uploadPhoto = async () => {
    if (!photo) return '';

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const fileExt = photo.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('habit-photos')
        .upload(fileName, photo);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('habit-photos')
        .getPublicUrl(data.path);

      setPhotoUrl(publicUrl);
      return publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast({
        title: "Upload Error",
        description: "Failed to upload photo. Please try again.",
        variant: "destructive"
      });
      return '';
    } finally {
      setIsUploading(false);
    }
  };

  const validatePhoto = async (url: string) => {
    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke('validate-image', {
        body: {
          imageUrl: url,
          habitDescription,
          habitTitle
        }
      });

      if (error) throw error;
      setValidationResult(data);
      return data;
    } catch (error) {
      console.error('Error validating photo:', error);
      toast({
        title: "Validation Error",
        description: "Could not validate photo. You'll still get basic bonus points.",
        variant: "destructive"
      });
      return { score: 5, bonusPoints: 5, reasoning: "Unable to validate image" };
    } finally {
      setIsValidating(false);
    }
  };

  const analyzeReflection = async (reflectionText: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('analyze-reflection', {
        body: {
          reflection: reflectionText,
          habitTitle,
          habitDescription
        }
      });

      if (error) throw error;
      setReflectionResult(data);
      return data;
    } catch (error) {
      console.error('Error analyzing reflection:', error);
      return { score: 3, bonusPoints: 3, feedback: "Thank you for your reflection!" };
    }
  };

  const handleSubmit = async () => {
    let finalPhotoUrl = '';
    let validationScore = 0;
    let reflectionScore = 0;

    // Handle photo upload and validation
    if (photo) {
      finalPhotoUrl = await uploadPhoto();
      if (finalPhotoUrl) {
        const validation = await validatePhoto(finalPhotoUrl);
        validationScore = validation.bonusPoints;
      }
    }

    // Handle reflection analysis
    if (reflection.trim()) {
      const analysis = await analyzeReflection(reflection.trim());
      reflectionScore = analysis.bonusPoints;
    }

    onSubmit({
      photoUrl: finalPhotoUrl,
      reflection: reflection.trim() || undefined,
      validationScore,
      reflectionScore
    });

    // Reset state
    setStep('choice');
    setPhoto(null);
    setPhotoPreview('');
    setPhotoUrl('');
    setReflection('');
    setValidationResult(null);
    setReflectionResult(null);
  };

  const handleSkip = () => {
    onSubmit({});
    setStep('choice');
    setPhoto(null);
    setPhotoPreview('');
    setReflection('');
    setValidationResult(null);
    setReflectionResult(null);
  };

  const getTotalBonusPoints = () => {
    return (validationResult?.bonusPoints || 0) + (reflectionResult?.bonusPoints || 0);
  };

  const renderChoiceStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Great job completing this habit!</h3>
        <p className="text-muted-foreground">
          You've earned <span className="font-bold text-primary">{isBonus ? '20' : '10'} base points</span>
        </p>
      </div>

      <div className="grid gap-4">
        <Button
          onClick={() => setStep('both')}
          className="h-auto p-4 flex flex-col items-center gap-2"
          variant="outline"
        >
          <div className="flex items-center gap-2 text-lg font-semibold">
            <Camera className="w-5 h-5" />
            <span>+</span>
            <Star className="w-5 h-5" />
          </div>
          <span>Add Photo + Reflection</span>
          <span className="text-sm text-muted-foreground">Maximum bonus points (up to 18 extra)</span>
        </Button>

        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={() => setStep('photo')}
            variant="outline"
            className="h-auto p-4 flex flex-col items-center gap-2"
          >
            <Camera className="w-5 h-5" />
            <span>Add Photo</span>
            <span className="text-sm text-muted-foreground">Up to 10 bonus points</span>
          </Button>

          <Button
            onClick={() => setStep('reflection')}
            variant="outline"
            className="h-auto p-4 flex flex-col items-center gap-2"
          >
            <Star className="w-5 h-5" />
            <span>Add Reflection</span>
            <span className="text-sm text-muted-foreground">Up to 8 bonus points</span>
          </Button>
        </div>

        <Button onClick={handleSkip} variant="ghost">
          Complete without bonus
        </Button>
      </div>
    </div>
  );

  const renderPhotoSection = () => (
    <div className="space-y-4">
      <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
        {photoPreview ? (
          <div className="space-y-4">
            <img
              src={photoPreview}
              alt="Preview"
              className="max-w-full max-h-48 mx-auto rounded-lg"
            />
            <Button
              onClick={() => {
                setPhoto(null);
                setPhotoPreview('');
                setValidationResult(null);
              }}
              variant="outline"
              size="sm"
            >
              <X className="w-4 h-4 mr-2" />
              Remove Photo
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Upload className="w-12 h-12 mx-auto text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Upload a photo showing you completing this habit
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
                id="photo-upload"
              />
              <Button asChild variant="outline">
                <label htmlFor="photo-upload" className="cursor-pointer">
                  Choose Photo
                </label>
              </Button>
            </div>
          </div>
        )}
      </div>

      {validationResult && (
        <div className="bg-secondary p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Check className="w-5 h-5 text-green-600" />
            <span className="font-semibold">Photo Validated!</span>
          </div>
          <p className="text-sm text-muted-foreground mb-2">{validationResult.reasoning}</p>
          <p className="font-semibold text-primary">
            +{validationResult.bonusPoints} bonus points
          </p>
        </div>
      )}
    </div>
  );

  const renderReflectionSection = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          Share your experience with this habit
        </label>
        <Textarea
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="How did it feel to complete this habit? What did you learn? Any challenges or insights?"
          rows={4}
          className="resize-none"
        />
      </div>

      {reflectionResult && (
        <div className="bg-secondary p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-5 h-5 text-yellow-600" />
            <span className="font-semibold">Reflection Analyzed!</span>
          </div>
          <p className="text-sm text-muted-foreground mb-2">{reflectionResult.feedback}</p>
          <p className="font-semibold text-primary">
            +{reflectionResult.bonusPoints} bonus points
          </p>
        </div>
      )}
    </div>
  );

  const renderCombinedStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Add Photo & Reflection</h3>
        <p className="text-muted-foreground">
          Maximize your bonus points with both photo evidence and thoughtful reflection
        </p>
      </div>

      {renderPhotoSection()}
      {renderReflectionSection()}

      {(validationResult || reflectionResult) && (
        <div className="bg-primary/10 p-4 rounded-lg border border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-5 h-5 text-primary" />
            <span className="font-semibold">Total Bonus: +{getTotalBonusPoints()} points!</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Great work on providing both evidence and reflection!
          </p>
        </div>
      )}

      <div className="flex gap-4">
        <Button
          onClick={handleSubmit}
          disabled={isUploading || isValidating}
          className="flex-1"
        >
          {isUploading || isValidating ? 'Processing...' : 'Complete Habit'}
        </Button>
        <Button onClick={() => setStep('choice')} variant="outline">
          Back
        </Button>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 'choice':
        return renderChoiceStep();
      case 'photo':
        return (
          <div className="space-y-6">
            {renderPhotoSection()}
            <div className="flex gap-4">
              <Button
                onClick={handleSubmit}
                disabled={!photo || isUploading || isValidating}
                className="flex-1"
              >
                {isUploading || isValidating ? 'Processing...' : 'Complete with Photo'}
              </Button>
              <Button onClick={() => setStep('choice')} variant="outline">
                Back
              </Button>
            </div>
          </div>
        );
      case 'reflection':
        return (
          <div className="space-y-6">
            {renderReflectionSection()}
            <div className="flex gap-4">
              <Button
                onClick={handleSubmit}
                disabled={!reflection.trim()}
                className="flex-1"
              >
                Complete with Reflection
              </Button>
              <Button onClick={() => setStep('choice')} variant="outline">
                Back
              </Button>
            </div>
          </div>
        );
      case 'both':
        return renderCombinedStep();
      default:
        return renderChoiceStep();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isBonus && <Star className="w-5 h-5 text-yellow-500" />}
            {habitTitle}
          </DialogTitle>
          <DialogDescription>{habitDescription}</DialogDescription>
        </DialogHeader>
        
        {renderCurrentStep()}
      </DialogContent>
    </Dialog>
  );
};