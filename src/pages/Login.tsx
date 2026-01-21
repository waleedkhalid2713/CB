import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Mail, Lock, Building2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

export default function Login() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState('');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAccessDenied(false);
    setAccessDeniedMessage('');

    const { error } = await signIn(loginEmail, loginPassword);
    
    if (error) {
      // Check if it's an access denied error (unregistered user)
      if (error.message?.includes('Access denied') || error.message?.includes('not registered')) {
        setAccessDenied(true);
        setAccessDeniedMessage(error.message);
        
        // Notify admin via edge function (fire and forget)
        try {
          supabase.functions.invoke('notify-admin-login-attempt', {
            body: {
              email: loginEmail,
              timestamp: new Date().toISOString(),
            },
          }).then(({ error: fnError }) => {
            if (fnError) {
              console.error('Failed to notify admin:', fnError);
            } else {
              console.log('Admin notified of unregistered login attempt');
            }
          });
        } catch (e) {
          console.error('Error calling notification function:', e);
        }
        
        setIsLoading(false);
        return;
      }
      
      toast.error(error.message || 'Failed to sign in');
      setIsLoading(false);
      return;
    }

    toast.success('Welcome back!');
    navigate('/');
  };

  const handleTryAgain = () => {
    setAccessDenied(false);
    setAccessDeniedMessage('');
    setLoginEmail('');
    setLoginPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-xl border-0 bg-card/95 backdrop-blur">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Building2 className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">C&B Processor</CardTitle>
            <CardDescription>
              Sign in to your account to continue
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {accessDenied ? (
              <div className="space-y-4">
                <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
                  <ShieldAlert className="h-5 w-5" />
                  <AlertTitle className="font-semibold">Access Denied</AlertTitle>
                  <AlertDescription className="mt-2">
                    {accessDeniedMessage || 'Your account is not registered in the system.'}
                  </AlertDescription>
                </Alert>
                
                <div className="rounded-lg border border-muted bg-muted/30 p-4 space-y-2">
                  <p className="text-sm font-medium text-foreground">What to do next?</p>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Contact your system administrator</li>
                    <li>Request access to the C&B Processor</li>
                    <li>Provide your email: <span className="font-mono text-xs bg-muted px-1 rounded">{loginEmail}</span></li>
                  </ul>
                </div>

                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={handleTryAgain}
                >
                  Try with different credentials
                </Button>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
