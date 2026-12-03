import {app} from '@azure/functions';
import {handle} from '../intake.mjs';
app.http('business-box-enquiry',{methods:['POST','OPTIONS'],authLevel:'anonymous',route:'business-box-enquiry',handler:request=>handle(request)});
