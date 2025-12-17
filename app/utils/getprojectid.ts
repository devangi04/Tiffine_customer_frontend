// app/utils/getProjectId.ts
import Constants from 'expo-constants';

export const getProjectId = (): string => {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error('No projectId found in app.json');
  return projectId;
};
