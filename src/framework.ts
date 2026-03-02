import "reflect-metadata";
import * as coreApi from './core';
import * as pipelineApi from './pipeline';
import * as microservicesApi from './microservices';
import * as scheduleApi from './schedule';
import { setupMainThreadMessaging } from './messaging';

// Expose the framework to the global window for standalone usage
(window as any).BrowserJs = {
    ...coreApi,
    ...pipelineApi,
    ...microservicesApi,
    ...scheduleApi,
    setupMainThreadMessaging
};
