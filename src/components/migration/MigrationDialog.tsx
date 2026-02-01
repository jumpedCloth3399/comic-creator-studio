import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MigrationResult,
  ComicBackup,
  getBackups,
  restoreBackup,
  deleteBackup,
  clearAllBackups,
  exportComicAsJSON,
  importComicFromJSON,
  getBackupStorageSize,
  CURRENT_VERSION,
  VERSION_HISTORY,
} from '@/lib/migration';
import { useComicStore } from '@/hooks/useComicStore';
import { Comic } from '@/types/comic';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  Upload,
  Trash2,
  Clock,
  Database,
  FileJson,
  ArrowRight,
  Sparkles,
  Shield,
  HardDrive,
} from 'lucide-react';
import { toast } from 'sonner';

interface MigrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  migrationResult?: MigrationResult | null;
  onMigrationComplete?: (comic: Comic) => void;
}

export const MigrationDialog = ({
  open,
  onOpenChange,
  migrationResult,
  onMigrationComplete,
}: MigrationDialogProps) => {
  const { comic } = useComicStore();
  const [backups, setBackups] = useState<ComicBackup[]>([]);
  const [storageSize, setStorageSize] = useState(0);
  const [selectedBackup, setSelectedBackup] = useState<string | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<MigrationResult | null>(null);

  // Load backups
  useEffect(() => {
    if (open) {
      setBackups(getBackups());
      setStorageSize(getBackupStorageSize());
    }
  }, [open]);

  // Format bytes to human readable
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleString();
  };

  // Handle backup restore
  const handleRestore = useCallback(() => {
    if (!selectedBackup) return;

    const result = restoreBackup(selectedBackup);
    if (result.success && result.data) {
      // The restored data might need migration
      onMigrationComplete?.(result.data as Comic);
      toast.success('Backup restored successfully');
      onOpenChange(false);
    } else {
      toast.error(result.error || 'Failed to restore backup');
    }
    setShowRestoreConfirm(false);
    setSelectedBackup(null);
  }, [selectedBackup, onMigrationComplete, onOpenChange]);

  // Handle backup delete
  const handleDeleteBackup = useCallback((backupId: string) => {
    if (deleteBackup(backupId)) {
      setBackups(getBackups());
      setStorageSize(getBackupStorageSize());
      toast.success('Backup deleted');
    } else {
      toast.error('Failed to delete backup');
    }
  }, []);

  // Handle clear all backups
  const handleClearAll = useCallback(() => {
    if (clearAllBackups()) {
      setBackups([]);
      setStorageSize(0);
      toast.success('All backups cleared');
    } else {
      toast.error('Failed to clear backups');
    }
    setShowClearConfirm(false);
  }, []);

  // Handle export
  const handleExport = useCallback(() => {
    if (comic) {
      exportComicAsJSON(comic);
      toast.success('Comic exported successfully');
    }
  }, [comic]);

  // Handle import
  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const result = await importComicFromJSON(file);
    setImportResult(result);
    setIsImporting(false);

    if (result.success && result.comic) {
      toast.success('Comic imported and migrated successfully');
      onMigrationComplete?.(result.comic);
    } else {
      toast.error('Import failed: ' + result.errors.join(', '));
    }

    // Reset file input
    e.target.value = '';
  }, [onMigrationComplete]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-bangers text-2xl flex items-center gap-2">
              <Database className="w-6 h-6 text-primary" />
              Comic Migration & Backup
            </DialogTitle>
            <DialogDescription className="font-comic">
              Manage your comic data, backups, and migrations
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="status" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="grid grid-cols-3">
              <TabsTrigger value="status" className="font-comic text-sm">
                <Sparkles className="w-4 h-4 mr-1" />
                Status
              </TabsTrigger>
              <TabsTrigger value="backups" className="font-comic text-sm">
                <Shield className="w-4 h-4 mr-1" />
                Backups
              </TabsTrigger>
              <TabsTrigger value="import-export" className="font-comic text-sm">
                <FileJson className="w-4 h-4 mr-1" />
                Import/Export
              </TabsTrigger>
            </TabsList>

            {/* Status Tab */}
            <TabsContent value="status" className="flex-1 overflow-auto mt-4">
              <div className="space-y-4">
                {/* Current Version Info */}
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bangers text-lg">Current Version</h3>
                    <Badge variant="default" className="font-comic">
                      V{CURRENT_VERSION}
                    </Badge>
                  </div>
                  <p className="font-comic text-sm text-muted-foreground">
                    {VERSION_HISTORY[CURRENT_VERSION as keyof typeof VERSION_HISTORY]}
                  </p>
                </div>

                {/* Migration Result (if any) */}
                {(migrationResult || importResult) && (
                  <MigrationResultDisplay 
                    result={migrationResult || importResult!} 
                  />
                )}

                {/* Comic Info */}
                {comic && (
                  <div className="p-4 border border-border rounded-lg">
                    <h3 className="font-bangers text-lg mb-3">Current Comic</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm font-comic">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Title:</span>
                        <span>{comic.metadata.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Version:</span>
                        <Badge variant="outline">V{comic.version}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Pages:</span>
                        <span>{comic.pages.length}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Panels:</span>
                        <span>{comic.pages.reduce((sum, p) => sum + p.panels.length, 0)}</span>
                      </div>
                      <div className="flex items-center gap-2 col-span-2">
                        <span className="text-muted-foreground">Created:</span>
                        <span>{formatDate(comic.metadata.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2 col-span-2">
                        <span className="text-muted-foreground">Modified:</span>
                        <span>{formatDate(comic.metadata.modifiedAt)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Version History */}
                <div className="p-4 border border-border rounded-lg">
                  <h3 className="font-bangers text-lg mb-3">Version History</h3>
                  <div className="space-y-2">
                    {Object.entries(VERSION_HISTORY).map(([version, description]) => (
                      <div 
                        key={version}
                        className={`flex items-start gap-3 p-2 rounded ${
                          Number(version) === CURRENT_VERSION ? 'bg-primary/10' : ''
                        }`}
                      >
                        <Badge 
                          variant={Number(version) === CURRENT_VERSION ? 'default' : 'outline'}
                          className="font-comic shrink-0"
                        >
                          V{version}
                        </Badge>
                        <span className="font-comic text-sm">{description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Backups Tab */}
            <TabsContent value="backups" className="flex-1 overflow-hidden flex flex-col mt-4">
              {/* Storage Info */}
              <div className="p-3 bg-muted rounded-lg mb-4 shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-comic text-sm flex items-center gap-2">
                    <HardDrive className="w-4 h-4" />
                    Backup Storage
                  </span>
                  <span className="font-comic text-sm">
                    {formatBytes(storageSize)} / 5 MB
                  </span>
                </div>
                <Progress value={(storageSize / (5 * 1024 * 1024)) * 100} className="h-2" />
              </div>

              {/* Backup List */}
              <ScrollArea className="flex-1">
                {backups.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="font-comic">No backups available</p>
                    <p className="font-comic text-sm">Backups are created automatically during migrations</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {backups.map((backup) => (
                      <motion.div
                        key={backup.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Clock className="w-4 h-4 text-muted-foreground" />
                              <span className="font-comic text-sm">
                                {formatDate(backup.timestamp)}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                V{backup.version}
                              </Badge>
                            </div>
                            <p className="font-comic text-sm text-muted-foreground">
                              {backup.reason}
                            </p>
                            <p className="font-comic text-xs text-muted-foreground mt-1">
                              Size: {formatBytes(backup.size)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedBackup(backup.id);
                                setShowRestoreConfirm(true);
                              }}
                              className="h-8 w-8 p-0"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteBackup(backup.id)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Clear All Button */}
              {backups.length > 0 && (
                <div className="pt-4 border-t border-border shrink-0">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowClearConfirm(true)}
                    className="w-full font-comic"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Clear All Backups
                  </Button>
                </div>
              )}
            </TabsContent>

            {/* Import/Export Tab */}
            <TabsContent value="import-export" className="flex-1 overflow-auto mt-4">
              <div className="space-y-4">
                {/* Export */}
                <div className="p-4 border border-border rounded-lg">
                  <h3 className="font-bangers text-lg mb-2 flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Export Comic
                  </h3>
                  <p className="font-comic text-sm text-muted-foreground mb-4">
                    Download your comic as a JSON file for backup or transfer
                  </p>
                  <Button 
                    onClick={handleExport}
                    disabled={!comic}
                    className="font-comic"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export as JSON
                  </Button>
                </div>

                {/* Import */}
                <div className="p-4 border border-border rounded-lg">
                  <h3 className="font-bangers text-lg mb-2 flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Import Comic
                  </h3>
                  <p className="font-comic text-sm text-muted-foreground mb-4">
                    Import a comic from a JSON file. Old formats will be automatically migrated.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      id="import-file"
                      accept=".json"
                      onChange={handleImport}
                      className="hidden"
                    />
                    <Button 
                      onClick={() => document.getElementById('import-file')?.click()}
                      disabled={isImporting}
                      className="font-comic"
                    >
                      {isImporting ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Importing...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Import JSON File
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Import Result */}
                {importResult && (
                  <MigrationResultDisplay result={importResult} />
                )}
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} className="font-comic">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore Confirmation */}
      <AlertDialog open={showRestoreConfirm} onOpenChange={setShowRestoreConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">Restore Backup?</AlertDialogTitle>
            <AlertDialogDescription className="font-comic">
              This will replace your current comic with the backup. Your current work will be lost unless you export it first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} className="font-comic">
              Restore
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear All Confirmation */}
      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-bangers">Clear All Backups?</AlertDialogTitle>
            <AlertDialogDescription className="font-comic">
              This will permanently delete all {backups.length} backup(s). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-comic">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleClearAll} 
              className="font-comic bg-destructive hover:bg-destructive/90"
            >
              Clear All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

// ============================================
// Migration Result Display Component
// ============================================

interface MigrationResultDisplayProps {
  result: MigrationResult;
}

const MigrationResultDisplay = ({ result }: MigrationResultDisplayProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-lg ${
        result.success 
          ? 'bg-green-500/10 border border-green-500/20' 
          : 'bg-destructive/10 border border-destructive/20'
      }`}
    >
      <div className="flex items-start gap-3">
        {result.success ? (
          <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        )}
        <div className="flex-1">
          <h3 className="font-bangers text-lg">
            {result.success ? 'Migration Successful' : 'Migration Failed'}
          </h3>
          
          {/* Version Info */}
          <div className="flex items-center gap-2 mt-2 font-comic text-sm">
            <Badge variant="outline">V{result.fromVersion}</Badge>
            <ArrowRight className="w-4 h-4" />
            <Badge variant={result.success ? 'default' : 'outline'}>V{result.toVersion}</Badge>
          </div>

          {/* Migration Steps */}
          {result.migrationSteps.length > 0 && (
            <div className="mt-3">
              <p className="font-comic text-sm text-muted-foreground mb-1">Steps:</p>
              <ul className="text-sm font-comic space-y-1">
                {result.migrationSteps.map((step, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="mt-3">
              <p className="font-comic text-sm text-yellow-600 mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Warnings:
              </p>
              <ul className="text-sm font-comic text-yellow-600 space-y-1 ml-4">
                {result.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Errors */}
          {result.errors.length > 0 && (
            <div className="mt-3">
              <p className="font-comic text-sm text-destructive mb-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Errors:
              </p>
              <ul className="text-sm font-comic text-destructive space-y-1 ml-4">
                {result.errors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default MigrationDialog;
