package com.sailpoint.plugin.singleagg.rest;

import java.text.DateFormat;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import sailpoint.api.Aggregator;
import sailpoint.api.SailPointContext;
import sailpoint.connector.Connector;
import sailpoint.connector.ConnectorFactory;
import sailpoint.connector.ObjectNotFoundException;
import sailpoint.object.Application;
import sailpoint.object.Attributes;
import sailpoint.object.Link;
import sailpoint.object.ResourceObject;
import sailpoint.object.Rule;
import sailpoint.object.TaskResult;
import sailpoint.rest.plugin.BasePluginResource;
import sailpoint.rest.plugin.RequiredRight;
import sailpoint.tools.Message;

@Path("SingleAccountAggregation")
@Produces(MediaType.APPLICATION_JSON)
public class SingleAccountAggregationResource extends BasePluginResource {

    private static final Log LOG = LogFactory.getLog(SingleAccountAggregationResource.class);

    @Override
    public String getPluginName() {
        return "SingleAccountAggregation";
    }

    /** The client sends only the link id; application and nativeIdentity are read server-side. */
    @POST
    @Path("links/{linkId}")
    @RequiredRight("SingleAccountAggregation")
    public Map<String, Object> aggregate(@PathParam("linkId") String linkId) {
        try {
            SailPointContext context = getContext();
            Link link = context.getObjectById(Link.class, linkId);
            if (link == null) {
                return failure("Account no longer exists. Reload the page.");
            }
            Application app = link.getApplication();
            String nativeIdentity = link.getNativeIdentity();
            LOG.info(getLoggedInUserName() + " aggregating " + nativeIdentity + " from " + app.getName());

            Connector connector = ConnectorFactory.getConnector(app, link.getInstance());
            if (connector == null) {
                return failure("No connector for application " + app.getName());
            }

            ResourceObject object = null;
            try {
                object = connector.getObject("account", nativeIdentity, null);
            } catch (ObjectNotFoundException e) {
                LOG.warn("Not found on target: " + nativeIdentity, e);
            }
            if (object == null) {
                return failure("Account not found on target");
            }

            object = customize(context, app, connector, object);

            Attributes<String, Object> args = new Attributes<String, Object>();
            args.put("promoteAttributes", "true");
            args.put("correlateEntitlements", "true");
            args.put("noOptimizeReaggregation", "true");

            TaskResult result = new Aggregator(context, args).aggregate(app, object);
            if (result == null) {
                return failure("Aggregation returned no result");
            }
            List<Message> errors = result.getMessagesByType(Message.Type.Error);
            if (errors != null && !errors.isEmpty()) {
                LOG.error("Aggregation errors for " + nativeIdentity + ": " + errors);
                return failure(errors.get(0).getLocalizedMessage(getLocale(), getUserTimeZone()));
            }

            Map<String, Object> response = new HashMap<String, Object>();
            response.put("success", true);
            context.decache();
            Link fresh = context.getObjectById(Link.class, linkId);
            if (fresh != null && fresh.getLastRefresh() != null) {
                DateFormat format = DateFormat.getDateInstance(DateFormat.MEDIUM, getLocale());
                format.setTimeZone(getUserTimeZone());
                response.put("lastRefresh", format.format(fresh.getLastRefresh()));
                response.put("status", fresh.isDisabled() ? "Disabled" : fresh.isLocked() ? "Locked" : "Active");
            }
            return response;
        } catch (Exception e) {
            LOG.error("Single account aggregation failed for link " + linkId, e);
            return failure("Aggregation failed: " + e.getMessage());
        }
    }

    private ResourceObject customize(SailPointContext context, Application app, Connector connector,
                                     ResourceObject object) {
        try {
            Rule rule = app.getCustomizationRule();
            if (rule == null) {
                return object;
            }
            Map<String, Object> args = new HashMap<String, Object>();
            args.put("context", context);
            args.put("log", LOG);
            args.put("object", object);
            args.put("application", app);
            args.put("connector", connector);
            args.put("state", new HashMap<String, Object>());
            Object output = context.runRule(rule, args, null);
            return output != null ? (ResourceObject) output : object;
        } catch (Exception e) {
            // Same as the original rule: log and aggregate the uncustomized object.
            LOG.error("Customization rule failed for application " + app.getName(), e);
            return object;
        }
    }

    private static Map<String, Object> failure(String message) {
        Map<String, Object> response = new HashMap<String, Object>();
        response.put("success", false);
        response.put("message", message);
        return response;
    }
}
